'use strict';
const $=id=>document.getElementById(id), tau=2*Math.PI, fmt=(x,n=2)=>x.toFixed(n).replace('.',',').replace('-','−');
const data=[.01,.05,.1,.2,.5,1].map(f=>{
 const w=tau*f, a=1/Math.hypot(1,w), lag=Math.atan(w);
 return {f,w,a,lag,T:1/f,U:5*a,dt:lag/w,phi:-lag*360/tau,db:20*Math.log10(a)}
});
let rpm=true,angle=0;
const rev=n=>Math.round(n).toLocaleString('de-DE'), reading=v=>rpm?rev(1500+100*v)+' U/min':fmt(v)+' V';
function units(on){
 rpm=on;press('rpm',rpm);press('volt',!rpm);
 $('ticks').innerHTML=(rpm?['1.000','1.500','2.000 U/min']:['−5','0','+5 V']).map(t=>'<span>'+t+'</span>').join('');
 $('params').textContent='PT1 · K = 1 · T = 1 s · '+(rpm?'±500 U/min':'±5 V');
 $('ampHead').textContent=rpm?'Amplitude · U/min':'Ûₐ · V';
 $('wave').setAttribute('aria-label',rpm?'Solldrehzahl und Motordrehzahl über der Zeit':'Eingang und Ausgang in Volt über der Zeit');
 update()
}
$('rpm').onclick=()=>units(true);$('volt').onclick=()=>units(false);
let zoom=false,rate=1;
let selected=2,run=!matchMedia('(prefers-reduced-motion: reduce)').matches,arrows=false,db=false,phase=0,old=0;
const saved=new Set(),press=(id,on)=>$(id).setAttribute('aria-pressed',String(on));
data.forEach(({f},i)=>{
 let el=document.createElement('button'); el.textContent=fmt(f);el.setAttribute('aria-label',fmt(f)+' Hz');el.onclick=()=>{selected=i;phase=0;old=0;update()};$('freq').append(el);
 $('choice').add(new Option(fmt(f)+' Hz',i));
});
$('choice').selectedIndex=-1;
function update(){
 const s=data[selected],pass=s.a>=.9,col=pass?'#087452':'#a44b0c';
 [...$('freq').children].forEach((el,i)=>el.setAttribute('aria-pressed',String(selected===i)));
 $('range').textContent='Motor · '+(rpm?rev(1500-100*s.U)+' bis '+rev(1500+100*s.U)+' U/min':'±'+fmt(s.U,3)+' V');
 $('ratio').textContent=fmt(100*s.a,1)+' %';$('fill').style.width=100*s.a+'%';$('fill').style.background=col;
 $('state').textContent=pass?'Ziel erreicht':'Unter 90 %';$('state').style.color=col;
 $('values').innerHTML=[['ω',fmt(s.w,4)+' rad/s'],['Tₚ',s.T+' s'],[rpm?'Δn̂':'Ûₐ',rpm?rev(100*s.U)+' U/min':fmt(s.U,3)+' V'],['A',fmt(s.a,3)],['Δt',fmt(s.dt,3)+' s'],['φ',fmt(s.phi,1)+'°']].map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('');
 $('record').disabled=saved.has(selected);$('record').textContent=saved.has(selected)?'✓ Messwert übernommen':'Messwert übernehmen';
 $('count').textContent=saved.size+' / 6';$('rows').innerHTML=data.map((m,i)=>'<tr class="'+(i===selected?'current':'')+'"><td>'+fmt(m.f)+'</td>'+[fmt(m.w,4),m.T,rpm?rev(100*m.U):fmt(m.U,3),fmt(m.a,3),fmt(m.dt,3),fmt(m.phi,1)].map(v=>'<td>'+(saved.has(i)?v:'–')+'</td>').join('')+'</tr>').join('');
 $('choice').disabled=$('test').disabled=saved.size<6;
 $('feedback').textContent=saved.size<6?'Übernehmen Sie alle sechs Messwerte, um Ihre Empfehlung zu prüfen.':'Wählen Sie die schnellste geeignete Einstellung.';
 press('fixed',!zoom);press('zoom',zoom);
 const count=20*s.f;
 $('cycles').textContent=zoom?'2 Perioden in '+(2*s.T)+' s':(count===.2?'⅕ Periode':count===1?'1 Periode':count+' Perioden')+' in 20 s';
 $('pause').textContent=run?'Ⅱ  Pause':'▶  Start';press('measure',arrows);wave();plot();
}
$('pause').onclick=()=>{run=!run;update()};
$('fixed').onclick=()=>{zoom=false;arrows=false;update()};
$('zoom').onclick=()=>{zoom=true;update()};
$('speed').onchange=()=>{rate=Number($('speed').value);old=0};
$('measure').onclick=()=>{arrows=!arrows;if(arrows){run=false;zoom=true}update()};
$('record').onclick=()=>{saved.add(selected);update()};
$('reset').onclick=()=>{saved.clear();selected=2;zoom=false;rate=1;$('speed').value='1';phase=0;arrows=false;db=false;press('bode',false);$('choice').selectedIndex=-1;update()};
$('test').onclick=()=>{
 const i=$('choice').selectedIndex;
 $('feedback').textContent=i<0?'Wählen Sie eine Frequenz.':data[i].a<.9?'Bei '+fmt(data[i].f)+' Hz erreicht der Motor nur '+fmt(100*data[i].a,1)+' %. Versuchen Sie eine niedrigere Frequenz.':i===0?'Die Amplitude reicht aus. Geht es noch schneller?':'Richtig! Bei 0,05 Hz dauert ein Zyklus 20 s. Der Motor erreicht 95,4 % und dreht mit 1.023 bis 1.977 U/min. Bei 0,10 Hz sind es nur noch 84,7 %. Die tatsächliche 90-%-Grenze liegt zwischen diesen beiden Messpunkten.';
};
$('bode').onclick=()=>{db=!db;press('bode',db);plot()};
$('screen').onclick=()=>press('screen',document.body.classList.toggle('big'));
$('share').onclick=()=>$('qr').showModal();
function pen(id){
 const el=$(id),w=el.clientWidth,h=el.clientHeight,d=Math.min(devicePixelRatio||1,3),c=el.getContext('2d');
 if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){el.width=Math.round(w*d);el.height=Math.round(h*d)}
 c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
 function line(x,y,u,v,color,width=1,dash=[]){c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();c.setLineDash([])}
 function label(t,x,y,color,align='center',bold=false){c.font=(bold?'bold ':'')+(w<450?11:document.body.classList.contains('big')?17:13)+'px Segoe UI, sans-serif';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(t,x,y)}
 function dot(x,y,color,r=4){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
 return {c,w,h,line,label,dot}
}
function wave(){
 const {c,w,h,line,label,dot}=pen('wave'),s=data[selected],L=rpm?46:35,R=w-19,B=h-34,H=40,
 span=zoom?2*s.T:20,cycles=span*s.f,offset=Math.floor(phase/cycles)*cycles,
 X=q=>L+(R-L)*(q-offset)/cycles,Y=v=>(B+H)/2-v*(B-H)/12,ink='#c1d9ea',sky='#69daff',gold='#ffc25d';
 for(let i=0;i<=8;i++){let x=X(offset+cycles*i/8);line(x,H,x,B,'#274256');if(w>480||i%2===0)label(String(+(offset*s.T+i*span/8).toFixed(3)).replace('.',','),x,B+15,ink)}
 for(let v=-5;v<=5;v++){line(L,Y(v),R,Y(v),v?'#243f55':'#7090a9');if(v%5===0)label(rpm?rev(1500+100*v):v,L-9,Y(v),ink,'right')}
 label(rpm?'n / (U/min)':'U / V',2,18,ink,'left');label('t / s',R,h-4,ink,'right');
 function curve(amp,lag,color,dash){
 c.beginPath();for(let i=0;i<=800;i++){let q=offset+cycles*i/800;c.lineTo(X(q),Y(amp*Math.sin(tau*q-lag)))}c.strokeStyle=color;c.lineWidth=cycles>10?1.7:2.7;c.setLineDash(cycles>10&&dash.length?[4,3]:dash);c.stroke();c.setLineDash([]);
 dot(X(phase),Y(amp*Math.sin(tau*phase-lag)),color,5)}
 line(X(phase),H,X(phase),B,'#b3cde688',1,[3,4]);curve(5,0,sky,[7,5]);curve(s.U,s.lag,gold,[]);
 if(arrows){
 const p=X(offset+.25),q=X(offset+1.25),r=X(offset+1.25+s.lag/tau),j=X(offset+1),k=X(offset+1+s.lag/tau),pink='#ffaade';
 function arrow(x,y,u,v,color){let a=Math.atan2(v-y,u-x);line(x,y,u,v,color,1.6);for(let n of [-.5,.5])line(u,v,u-6*Math.cos(a+n),v-6*Math.sin(a+n),color,1.6)}
 for(let x of [p,q])line(x,29,x,Y(5),sky,1,[3,3]);
 arrow((p+q)/2,30,p,30,sky);arrow((p+q)/2,30,q,30,sky);label('Tₚ = '+s.T+' s',(p+q)/2,16,sky,'center',true);
 for(let x of [j,k])line(x,Y(0),x,B-16,pink,1,[3,3]);
 arrow(j-20,B-18,j,B-18,pink);arrow(k+20,B-18,k,B-18,pink);label('Δt',(k+j)/2,B-5,pink,'center',true);
 arrow(r,Y(0),r,Y(s.U),gold);arrow(r,Y(s.U),r,Y(0),gold);label(rpm?'Δn̂':'Ûₐ',r+8,Math.min(Y(s.U/2),Y(0)-24),gold,'left',true)
 }
 $('clock').textContent='t = '+fmt(phase*s.T)+' s';
 const v=s.U*Math.sin(tau*phase-s.lag),ref=5*Math.sin(tau*phase);
 $('target').textContent=reading(ref);$('real').textContent=reading(v);
 $('actual').textContent=rev(1500+v*100);
 $('direction').textContent=run?(Math.cos(tau*phase-s.lag)>0?'↑ schneller':'↓ langsamer'):'Pause';
 $('pin').style.left=(50+10*v)+'%';$('setpin').style.left=(50+10*ref)+'%';
 $('disc').setAttribute('transform','rotate('+angle+' 239 75)');
}
function plot(){
 const {w,h,label,line,dot}=pen('plot'),left=48,right=w-26,X=f=>left+(Math.log10(f)+2)*(right-left)/2,ink='#304b62';
 $('explain').textContent=db?'Betrag in dB und Phase über der Kreisfrequenz ω. Die gestrichelte Linie entspricht 90 % der Amplitude.':'Übernommene Messpunkte über der Frequenz f. Die gestrichelte Linie markiert die 90-%-Anforderung.';
 for(let part=0;part<2;part++){
 const top=part*205+34,Y=v=>top+135*(part?-v/90:db?-v/20:1-v),col=part?'#7051ad':'#006ba8';
 label(part?'Phasenwinkel φ in °':db?'Betrag in dB':'Amplitudenverhältnis A',left,top-18,col,'left',true);
 label(db?'ω in rad/s':'f in Hz',right,top-18,ink,'right');
 for(let v of part?[0,-30,-60,-90]:db?[0,-5,-10,-15,-20]:[0,.25,.5,.75,1]){
 line(left,Y(v),right,Y(v),'#cddce8');label(String(v).replace('.',','),left-8,Y(v),ink,'right')}
 for(let {f,w:omega} of data){line(X(f),top,X(f),top+135,'#d7e3ed');label(db?fmt(omega,2):fmt(f),X(f),top+151,ink)}
 if(!part)line(left,Y(db?20*Math.log10(.9):.9),right,Y(db?20*Math.log10(.9):.9),'#bc620d',1.8,[6,4]);
 let prev;
 data.forEach((s,i)=>{if(!saved.has(i))return;let x=X(s.f),y=Y(part?s.phi:db?s.db:s.a);if(prev)line(...prev,x,y,col,2);dot(x,y,col,5);prev=[x,y]});
 }
}
function tick(t){if(run&&old&&t-old>=30){const dt=(t-old)/1000,s=data[selected],step=dt*rate*s.f;
 const n=1500+500*s.a*Math.sin(tau*(phase+step/2)-s.lag);
 angle=(angle+n*6*dt/40)%360;
 phase=(phase+step)%(zoom?2:Math.max(1,20*s.f));wave();old=t}if(!run||!old)old=t;requestAnimationFrame(tick)}
document.addEventListener('visibilitychange',()=>{old=0});
units(true);new ResizeObserver(()=>{wave();plot()}).observe($('wave'));requestAnimationFrame(tick);
