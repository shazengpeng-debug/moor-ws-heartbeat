const http = require('http');
const { WebSocketServer } = require('ws');
const PORT = process.env.PORT || 8080;
const SECRET = process.env.WS_SECRET || '';
const PAGE = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WS Heartbeat</title></head><body><h1>WebSocket Heartbeat</h1><p>status: <b id="s">connecting</b></p><p>last: <span id="t">-</span></p><script>const q=new URLSearchParams(location.search);const key=q.get("key")||"";const url=location.protocol.replace("http","ws")+"//"+location.host+"/"+(key?"?key="+encodeURIComponent(key):"");let ws,timer;function conn(){ws=new WebSocket(url);ws.onopen=()=>{document.getElementById("s").textContent="connected";timer=setInterval(()=>{if(ws.readyState===1)ws.send(JSON.stringify({type:"ping",t:Date.now()}))},20000)};ws.onmessage=e=>{document.getElementById("t").textContent=new Date().toISOString()+" "+e.data};ws.onclose=()=>{document.getElementById("s").textContent="closed, retry in 5s";clearInterval(timer);setTimeout(conn,5000)};ws.onerror=()=>{try{ws.close()}catch(e){}}}conn();</script></body></html>';
const server = http.createServer((req,res)=>{
if(req.url.startsWith('/health')){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({ok:true,clients:wss.clients.size,time:new Date().toISOString()}));return;}
res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(PAGE);
});
const wss = new WebSocketServer({server});
wss.on('connection',(ws,req)=>{
if(SECRET){const u=new URL(req.url,'http://x');if(u.searchParams.get('key')!==SECRET){ws.close(4401,'unauthorized');return;}}
ws.isAlive=true;ws.on('pong',()=>{ws.isAlive=true;});
ws.send(JSON.stringify({type:'welcome',time:new Date().toISOString()}));
ws.on('message',(data)=>{const m=data.toString();try{const j=JSON.parse(m);if(j.type==='ping'){ws.send(JSON.stringify({type:'pong',t:j.t||Date.now(),time:new Date().toISOString()}));return;}}catch(e){}ws.send(JSON.stringify({type:'echo',data:m,time:new Date().toISOString()}));});
});
setInterval(()=>{wss.clients.forEach((ws)=>{if(!ws.isAlive){ws.terminate();return;}ws.isAlive=false;ws.ping();});},25000);
server.listen(PORT,'0.0.0.0',()=>console.log('listening on '+PORT));
