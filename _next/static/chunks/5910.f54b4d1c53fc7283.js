"use strict";(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[5910],{29985:(e,t,r)=>{r.d(t,{Y:()=>n});var i=r(71646);class n extends i.BRH{constructor(e){super(e),this.type=i.ix0}parse(e){let t,r,n,a=function(e,t){switch(e){case 1:throw Error("THREE.HDRLoader: Read Error: "+(t||""));case 2:throw Error("THREE.HDRLoader: Write Error: "+(t||""));case 3:throw Error("THREE.HDRLoader: Bad File Format: "+(t||""));default:throw Error("THREE.HDRLoader: Memory Error: "+(t||""))}},l=function(e,t,r){t=t||1024;let i=e.pos,n=-1,a=0,l="",o=String.fromCharCode.apply(null,new Uint16Array(e.subarray(i,i+128)));for(;0>(n=o.indexOf("\n"))&&a<t&&i<e.byteLength;)l+=o,a+=o.length,i+=128,o=String.fromCharCode.apply(null,new Uint16Array(e.subarray(i,i+128)));return -1<n&&(!1!==r&&(e.pos+=a+n+1),l+o.slice(0,n))},o=new Uint8Array(e);o.pos=0;let s=function(e){let t,r,i=/^\s*GAMMA\s*=\s*(\d+(\.\d+)?)\s*$/,n=/^\s*EXPOSURE\s*=\s*(\d+(\.\d+)?)\s*$/,o=/^\s*FORMAT=(\S+)\s*$/,s=/^\s*\-Y\s+(\d+)\s+\+X\s+(\d+)\s*$/,f={valid:0,string:"",comments:"",programtype:"RGBE",format:"",gamma:1,exposure:1,width:0,height:0};for(!(e.pos>=e.byteLength)&&(t=l(e))||a(1,"no header found"),(r=t.match(/^#\?(\S+)/))||a(3,"bad initial token"),f.valid|=1,f.programtype=r[1],f.string+=t+"\n";!1!==(t=l(e));){if(f.string+=t+"\n","#"===t.charAt(0)){f.comments+=t+"\n";continue}if((r=t.match(i))&&(f.gamma=parseFloat(r[1])),(r=t.match(n))&&(f.exposure=parseFloat(r[1])),(r=t.match(o))&&(f.valid|=2,f.format=r[1]),(r=t.match(s))&&(f.valid|=4,f.height=parseInt(r[1],10),f.width=parseInt(r[2],10)),2&f.valid&&4&f.valid)break}return 2&f.valid||a(3,"missing format specifier"),4&f.valid||a(3,"missing image size specifier"),f}(o),f=s.width,u=s.height,h=function(e,t,r){if(t<8||t>32767||2!==e[0]||2!==e[1]||128&e[2])return new Uint8Array(e);t!==(e[2]<<8|e[3])&&a(3,"wrong scanline width");let i=new Uint8Array(4*t*r);i.length||a(4,"unable to allocate buffer space");let n=0,l=0,o=4*t,s=new Uint8Array(4),f=new Uint8Array(o),u=r;for(;u>0&&l<e.byteLength;){l+4>e.byteLength&&a(1),s[0]=e[l++],s[1]=e[l++],s[2]=e[l++],s[3]=e[l++],(2!=s[0]||2!=s[1]||(s[2]<<8|s[3])!=t)&&a(3,"bad rgbe scanline format");let r=0,h;for(;r<o&&l<e.byteLength;){let t=(h=e[l++])>128;if(t&&(h-=128),(0===h||r+h>o)&&a(3,"bad scanline data"),t){let t=e[l++];for(let e=0;e<h;e++)f[r++]=t}else f.set(e.subarray(l,l+h),r),r+=h,l+=h}for(let e=0;e<t;e++){let r=0;i[n]=f[e+r],r+=t,i[n+1]=f[e+r],r+=t,i[n+2]=f[e+r],r+=t,i[n+3]=f[e+r],n+=4}u--}return i}(o.subarray(o.pos),f,u);switch(this.type){case i.RQf:let c=new Float32Array(4*(n=h.length/4));for(let e=0;e<n;e++)!function(e,t,r,i){let n=Math.pow(2,e[t+3]-128)/255;r[i+0]=e[t+0]*n,r[i+1]=e[t+1]*n,r[i+2]=e[t+2]*n,r[i+3]=1}(h,4*e,c,4*e);t=c,r=i.RQf;break;case i.ix0:let d=new Uint16Array(4*(n=h.length/4));for(let e=0;e<n;e++)!function(e,t,r,n){let a=Math.pow(2,e[t+3]-128)/255;r[n+0]=i.GxU.toHalfFloat(Math.min(e[t+0]*a,65504)),r[n+1]=i.GxU.toHalfFloat(Math.min(e[t+1]*a,65504)),r[n+2]=i.GxU.toHalfFloat(Math.min(e[t+2]*a,65504)),r[n+3]=i.GxU.toHalfFloat(1)}(h,4*e,d,4*e);t=d,r=i.ix0;break;default:throw Error("THREE.HDRLoader: Unsupported type: "+this.type)}return{width:f,height:u,data:t,header:s.string,gamma:s.gamma,exposure:s.exposure,type:r,colorSpace:i.Zr2,minFilter:i.k6q,magFilter:i.k6q,generateMipmaps:!1,flipY:!0}}setDataType(e){return this.type=e,this}}},37928:(e,t,r)=>{r.d(t,{H:()=>L});var i=r(71646),n=Uint8Array,a=Uint16Array,l=Int32Array,o=new n([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),s=new n([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),f=new n([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),u=function(e,t){for(var r=new a(31),i=0;i<31;++i)r[i]=t+=1<<e[i-1];for(var n=new l(r[30]),i=1;i<30;++i)for(var o=r[i];o<r[i+1];++o)n[o]=o-r[i]<<5|i;return{b:r,r:n}},h=u(o,2),c=h.b,d=h.r;c[28]=258,d[258]=28;var p=u(s,0),m=p.b;p.r;for(var y=new a(32768),v=0;v<32768;++v){var g=(43690&v)>>1|(21845&v)<<1;g=(61680&(g=(52428&g)>>2|(13107&g)<<2))>>4|(3855&g)<<4,y[v]=((65280&g)>>8|(255&g)<<8)>>1}for(var w=function(e,t,r){for(var i,n=e.length,l=0,o=new a(t);l<n;++l)e[l]&&++o[e[l]-1];var s=new a(t);for(l=1;l<t;++l)s[l]=s[l-1]+o[l-1]<<1;if(r){i=new a(1<<t);var f=15-t;for(l=0;l<n;++l)if(e[l])for(var u=l<<4|e[l],h=t-e[l],c=s[e[l]-1]++<<h,d=c|(1<<h)-1;c<=d;++c)i[y[c]>>f]=u}else for(l=0,i=new a(n);l<n;++l)e[l]&&(i[l]=y[s[e[l]-1]++]>>15-e[l]);return i},b=new n(288),v=0;v<144;++v)b[v]=8;for(var v=144;v<256;++v)b[v]=9;for(var v=256;v<280;++v)b[v]=7;for(var v=280;v<288;++v)b[v]=8;for(var x=new n(32),v=0;v<32;++v)x[v]=5;var E=w(b,9,1),S=w(x,5,1),U=function(e){for(var t=e[0],r=1;r<e.length;++r)e[r]>t&&(t=e[r]);return t},A=function(e,t,r){var i=t/8|0;return(e[i]|e[i+1]<<8)>>(7&t)&r},H=function(e,t){var r=t/8|0;return(e[r]|e[r+1]<<8|e[r+2]<<16)>>(7&t)},R=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],C=function(e,t,r){var i=Error(t||R[e]);if(i.code=e,Error.captureStackTrace&&Error.captureStackTrace(i,C),!r)throw i;return i},M=function(e,t,r,i){var a,l,u,h=e.length,d=i?i.length:0;if(!h||t.f&&!t.l)return r||new n(0);var p=!r,y=p||2!=t.i,v=t.i;p&&(r=new n(3*h));var g=function(e){var t=r.length;if(e>t){var i=new n(Math.max(2*t,e));i.set(r),r=i}},b=t.f||0,x=t.p||0,R=t.b||0,M=t.l,G=t.d,F=t.m,_=t.n,L=8*h;do{if(!M){b=A(e,x,1);var O=A(e,x+1,3);if(x+=3,O)if(1==O)M=E,G=S,F=9,_=5;else if(2==O){var T=A(e,x,31)+257,z=A(e,x+10,15)+4,P=T+A(e,x+5,31)+1;x+=14;for(var k=new n(P),D=new n(19),B=0;B<z;++B)D[f[B]]=A(e,x+3*B,7);x+=3*z;for(var I=U(D),N=(1<<I)-1,W=w(D,I,1),B=0;B<P;){var V=W[A(e,x,N)];x+=15&V;var X=V>>4;if(X<16)k[B++]=X;else{var Y=0,q=0;for(16==X?(q=3+A(e,x,3),x+=2,Y=k[B-1]):17==X?(q=3+A(e,x,7),x+=3):18==X&&(q=11+A(e,x,127),x+=7);q--;)k[B++]=Y}}var j=k.subarray(0,T),Z=k.subarray(T);F=U(j),_=U(Z),M=w(j,F,1),G=w(Z,_,1)}else C(1);else{var X=((x+7)/8|0)+4,Q=e[X-4]|e[X-3]<<8,$=X+Q;if($>h){v&&C(0);break}y&&g(R+Q),r.set(e.subarray(X,$),R),t.b=R+=Q,t.p=x=8*$,t.f=b;continue}if(x>L){v&&C(0);break}}y&&g(R+131072);for(var J=(1<<F)-1,K=(1<<_)-1,ee=x;;ee=x){var Y=M[H(e,x)&J],et=Y>>4;if((x+=15&Y)>L){v&&C(0);break}if(Y||C(2),et<256)r[R++]=et;else if(256==et){ee=x,M=null;break}else{var er=et-254;if(et>264){var B=et-257,ei=o[B];er=A(e,x,(1<<ei)-1)+c[B],x+=ei}var en=G[H(e,x)&K],ea=en>>4;en||C(3),x+=15&en;var Z=m[ea];if(ea>3){var ei=s[ea];Z+=H(e,x)&(1<<ei)-1,x+=ei}if(x>L){v&&C(0);break}y&&g(R+131072);var el=R+er;if(R<Z){var eo=d-Z,es=Math.min(Z,el);for(eo+R<0&&C(3);R<es;++R)r[R]=i[eo+R]}for(;R<el;++R)r[R]=r[R-Z]}}t.l=M,t.p=ee,t.b=R,t.f=b,M&&(b=1,t.m=F,t.d=G,t.n=_)}while(!b);return R!=r.length&&p?(a=r,(l=0)<0&&(l=0),(null==(u=R)||u>a.length)&&(u=a.length),new n(a.subarray(l,u))):r.subarray(0,R)},G=new n(0);function F(e,t){var r;return M(e.subarray((r=t&&t.dictionary,((15&e[0])!=8||e[0]>>4>7||(e[0]<<8|e[1])%31)&&C(6,"invalid zlib data"),(e[1]>>5&1)==+!r&&C(6,"invalid zlib data: "+(32&e[1]?"need":"unexpected")+" dictionary"),(e[1]>>3&4)+2),-4),{i:2},t&&t.out,t&&t.dictionary)}var _="undefined"!=typeof TextDecoder&&new TextDecoder;try{_.decode(G,{stream:!0})}catch(e){}"function"==typeof queueMicrotask&&queueMicrotask;class L extends i.BRH{constructor(e){super(e),this.type=i.ix0,this.outputFormat=i.GWd,this.part=0}parse(e){let t=null,r=null,n={l:0,c:0,lc:0};function a(e,t,r,i,a){for(;r<e;)t=t<<8|P(i,a),r+=8;n.l=t>>(r-=e)&(1<<e)-1,n.c=t,n.lc=r}let l=Array(59),o={c:0,lc:0};function s(e,t,r,i){e=e<<8|P(r,i),t+=8,o.c=e,o.lc=t}let f={c:0,lc:0};function u(e,t,r,i,n,a,l,u,h){if(e==t){i<8&&(s(r,i,n,a),r=o.c,i=o.lc);let e=r>>(i-=8);if(e=new Uint8Array([e])[0],u.value+e>h)return!1;let t=l[u.value-1];for(;e-- >0;)l[u.value++]=t}else{if(!(u.value<h))return!1;l[u.value++]=e}f.c=r,f.lc=i}function h(e){let t=65535&e;return t>32767?t-65536:t}let c={a:0,b:0};function d(e,t){let r=h(e),i=h(t),n=r+(1&i)+(i>>1),a=n-i;c.a=n,c.b=a}function p(e,t){let r=65535&t,i=(65535&e)-(r>>1)&65535;c.a=r+i-32768&65535,c.b=i}function m(e,t,r,i,h,c){let d=r.value,p=z(t,r),m=z(t,r);r.value+=4;let y=z(t,r);if(r.value+=4,p<0||p>=65537||m<0||m>=65537)throw Error("THREE.EXRLoader: Something wrong with HUF_ENCSIZE");let v=Array(65537),g=Array(16384);for(let e=0;e<16384;e++)g[e]={},g[e].len=0,g[e].lit=0,g[e].p=null;let w=i-(r.value-d);if(!function(e,t,r,i,o,s){let f=0,u=0;for(;i<=o;i++){if(t.value-t.value>r)return!1;a(6,f,u,e,t);let l=n.l;if(f=n.c,u=n.lc,s[i]=l,63==l){if(t.value-t.value>r)throw Error("THREE.EXRLoader: Something wrong with hufUnpackEncTable");a(8,f,u,e,t);let l=n.l+6;if(f=n.c,u=n.lc,i+l>o+1)throw Error("THREE.EXRLoader: Something wrong with hufUnpackEncTable");for(;l--;)s[i++]=0;i--}else if(l>=59){let e=l-59+2;if(i+e>o+1)throw Error("THREE.EXRLoader: Something wrong with hufUnpackEncTable");for(;e--;)s[i++]=0;i--}}!function(e){for(let e=0;e<=58;++e)l[e]=0;for(let t=0;t<65537;++t)l[e[t]]+=1;let t=0;for(let e=58;e>0;--e){let r=t+l[e]>>1;l[e]=t,t=r}for(let t=0;t<65537;++t){let r=e[t];r>0&&(e[t]=r|l[r]++<<6)}}(s)}(e,r,w,p,m,v),y>8*(i-(r.value-d)))throw Error("THREE.EXRLoader: Something wrong with hufUncompress");!function(e,t,r,i){for(;t<=r;t++){let r=e[t]>>6,n=63&e[t];if(r>>n)throw Error("THREE.EXRLoader: Invalid table entry");if(n>14){let e=i[r>>n-14];if(e.len)throw Error("THREE.EXRLoader: Invalid table entry");if(e.lit++,e.p){let t=e.p;e.p=Array(e.lit);for(let r=0;r<e.lit-1;++r)e.p[r]=t[r]}else e.p=[,];e.p[e.lit-1]=t}else if(n){let e=0;for(let a=1<<14-n;a>0;a--){let a=i[(r<<14-n)+e];if(a.len||a.p)throw Error("THREE.EXRLoader: Invalid table entry");a.len=n,a.lit=t,e++}}}}(v,p,m,g),function(e,t,r,i,n,a,l,h,c){let d=0,p=0,m=Math.trunc(i.value+(n+7)/8);for(;i.value<m;)for(s(d,p,r,i),d=o.c,p=o.lc;p>=14;){let n=t[d>>p-14&16383];if(n.len)p-=n.len,u(n.lit,a,d,p,r,i,h,c,l),d=f.c,p=f.lc;else{let t;if(!n.p)throw Error("THREE.EXRLoader: hufDecode issues");for(t=0;t<n.lit;t++){let y=63&e[n.p[t]];for(;p<y&&i.value<m;)s(d,p,r,i),d=o.c,p=o.lc;if(p>=y&&e[n.p[t]]>>6==(d>>p-y&(1<<y)-1)){p-=y,u(n.p[t],a,d,p,r,i,h,c,l),d=f.c,p=f.lc;break}}if(t==n.lit)throw Error("THREE.EXRLoader: hufDecode issues")}}let y=8-n&7;for(d>>=y,p-=y;p>0;){let e=t[d<<14-p&16383];if(e.len)p-=e.len,u(e.lit,a,d,p,r,i,h,c,l),d=f.c,p=f.lc;else throw Error("THREE.EXRLoader: hufDecode issues")}}(v,g,e,r,y,m,c,h,{value:0})}function y(e){for(let t=1;t<e.length;t++){let r=e[t-1]+e[t]-128;e[t]=r}}function v(e,t){let r=0,i=Math.floor((e.length+1)/2),n=0,a=e.length-1;for(;!(n>a)&&(t[n++]=e[r++],!(n>a));){;t[n++]=e[i++]}}function g(e){let t=e.byteLength,r=[],i=0,n=new DataView(e);for(;t>0;){let e=n.getInt8(i++);if(e<0){let a=-e;t-=a+1;for(let e=0;e<a;e++)r.push(n.getUint8(i++))}else{t-=2;let a=n.getUint8(i++);for(let t=0;t<e+1;t++)r.push(a)}}return r}function w(e,t,r){let i,n=1;for(;n<64;)65280==(i=t[e.value])?n=64:i>>8==255?n+=255&i:(r[n]=i,n++),e.value++}function b(e,t){t[0]=i.GxU.fromHalfFloat(e[0]),t[1]=i.GxU.fromHalfFloat(e[1]),t[2]=i.GxU.fromHalfFloat(e[5]),t[3]=i.GxU.fromHalfFloat(e[6]),t[4]=i.GxU.fromHalfFloat(e[14]),t[5]=i.GxU.fromHalfFloat(e[15]),t[6]=i.GxU.fromHalfFloat(e[27]),t[7]=i.GxU.fromHalfFloat(e[28]),t[8]=i.GxU.fromHalfFloat(e[2]),t[9]=i.GxU.fromHalfFloat(e[4]),t[10]=i.GxU.fromHalfFloat(e[7]),t[11]=i.GxU.fromHalfFloat(e[13]),t[12]=i.GxU.fromHalfFloat(e[16]),t[13]=i.GxU.fromHalfFloat(e[26]),t[14]=i.GxU.fromHalfFloat(e[29]),t[15]=i.GxU.fromHalfFloat(e[42]),t[16]=i.GxU.fromHalfFloat(e[3]),t[17]=i.GxU.fromHalfFloat(e[8]),t[18]=i.GxU.fromHalfFloat(e[12]),t[19]=i.GxU.fromHalfFloat(e[17]),t[20]=i.GxU.fromHalfFloat(e[25]),t[21]=i.GxU.fromHalfFloat(e[30]),t[22]=i.GxU.fromHalfFloat(e[41]),t[23]=i.GxU.fromHalfFloat(e[43]),t[24]=i.GxU.fromHalfFloat(e[9]),t[25]=i.GxU.fromHalfFloat(e[11]),t[26]=i.GxU.fromHalfFloat(e[18]),t[27]=i.GxU.fromHalfFloat(e[24]),t[28]=i.GxU.fromHalfFloat(e[31]),t[29]=i.GxU.fromHalfFloat(e[40]),t[30]=i.GxU.fromHalfFloat(e[44]),t[31]=i.GxU.fromHalfFloat(e[53]),t[32]=i.GxU.fromHalfFloat(e[10]),t[33]=i.GxU.fromHalfFloat(e[19]),t[34]=i.GxU.fromHalfFloat(e[23]),t[35]=i.GxU.fromHalfFloat(e[32]),t[36]=i.GxU.fromHalfFloat(e[39]),t[37]=i.GxU.fromHalfFloat(e[45]),t[38]=i.GxU.fromHalfFloat(e[52]),t[39]=i.GxU.fromHalfFloat(e[54]),t[40]=i.GxU.fromHalfFloat(e[20]),t[41]=i.GxU.fromHalfFloat(e[22]),t[42]=i.GxU.fromHalfFloat(e[33]),t[43]=i.GxU.fromHalfFloat(e[38]),t[44]=i.GxU.fromHalfFloat(e[46]),t[45]=i.GxU.fromHalfFloat(e[51]),t[46]=i.GxU.fromHalfFloat(e[55]),t[47]=i.GxU.fromHalfFloat(e[60]),t[48]=i.GxU.fromHalfFloat(e[21]),t[49]=i.GxU.fromHalfFloat(e[34]),t[50]=i.GxU.fromHalfFloat(e[37]),t[51]=i.GxU.fromHalfFloat(e[47]),t[52]=i.GxU.fromHalfFloat(e[50]),t[53]=i.GxU.fromHalfFloat(e[56]),t[54]=i.GxU.fromHalfFloat(e[59]),t[55]=i.GxU.fromHalfFloat(e[61]),t[56]=i.GxU.fromHalfFloat(e[35]),t[57]=i.GxU.fromHalfFloat(e[36]),t[58]=i.GxU.fromHalfFloat(e[48]),t[59]=i.GxU.fromHalfFloat(e[49]),t[60]=i.GxU.fromHalfFloat(e[57]),t[61]=i.GxU.fromHalfFloat(e[58]),t[62]=i.GxU.fromHalfFloat(e[62]),t[63]=i.GxU.fromHalfFloat(e[63])}function x(e){let t=.5*Math.cos(3*3.14159/16),r=.5*Math.cos(3*3.14159/8),i=[,,,,],n=[,,,,],a=[,,,,],l=[,,,,];for(let o=0;o<8;++o){let s=8*o;i[0]=.4619398297234211*e[s+2],i[1]=r*e[s+2],i[2]=.4619398297234211*e[s+6],i[3]=r*e[s+6],n[0]=.4903926563794112*e[s+1]+t*e[s+3]+.2777854612564676*e[s+5]+.09754573032714427*e[s+7],n[1]=t*e[s+1]-.09754573032714427*e[s+3]-.4903926563794112*e[s+5]-.2777854612564676*e[s+7],n[2]=.2777854612564676*e[s+1]-.4903926563794112*e[s+3]+.09754573032714427*e[s+5]+t*e[s+7],n[3]=.09754573032714427*e[s+1]-.2777854612564676*e[s+3]+t*e[s+5]-.4903926563794112*e[s+7],a[0]=.35355362513961314*(e[s+0]+e[s+4]),a[3]=.35355362513961314*(e[s+0]-e[s+4]),a[1]=i[0]+i[3],a[2]=i[1]-i[2],l[0]=a[0]+a[1],l[1]=a[3]+a[2],l[2]=a[3]-a[2],l[3]=a[0]-a[1],e[s+0]=l[0]+n[0],e[s+1]=l[1]+n[1],e[s+2]=l[2]+n[2],e[s+3]=l[3]+n[3],e[s+4]=l[3]-n[3],e[s+5]=l[2]-n[2],e[s+6]=l[1]-n[1],e[s+7]=l[0]-n[0]}for(let o=0;o<8;++o)i[0]=.4619398297234211*e[16+o],i[1]=r*e[16+o],i[2]=.4619398297234211*e[48+o],i[3]=r*e[48+o],n[0]=.4903926563794112*e[8+o]+t*e[24+o]+.2777854612564676*e[40+o]+.09754573032714427*e[56+o],n[1]=t*e[8+o]-.09754573032714427*e[24+o]-.4903926563794112*e[40+o]-.2777854612564676*e[56+o],n[2]=.2777854612564676*e[8+o]-.4903926563794112*e[24+o]+.09754573032714427*e[40+o]+t*e[56+o],n[3]=.09754573032714427*e[8+o]-.2777854612564676*e[24+o]+t*e[40+o]-.4903926563794112*e[56+o],a[0]=.35355362513961314*(e[o]+e[32+o]),a[3]=.35355362513961314*(e[o]-e[32+o]),a[1]=i[0]+i[3],a[2]=i[1]-i[2],l[0]=a[0]+a[1],l[1]=a[3]+a[2],l[2]=a[3]-a[2],l[3]=a[0]-a[1],e[0+o]=l[0]+n[0],e[8+o]=l[1]+n[1],e[16+o]=l[2]+n[2],e[24+o]=l[3]+n[3],e[32+o]=l[3]-n[3],e[40+o]=l[2]-n[2],e[48+o]=l[1]-n[1],e[56+o]=l[0]-n[0]}let E=new Float32Array(1),S=new Uint32Array(E.buffer);function U(e){E[0]=e;let t=S[0],r=t>>>16&32768,i=0x7fffffff&t;return i>=0x47800000?r|(i>0x7f800000?32256:31744):i<0x38800000?(E[0]=Math.abs(e)+.5,r|S[0]-0x3f000000):r|i+4095+(i>>>13&1)-0x38000000>>>13}function A(e,t,n){if(null===r){r=new Uint16Array(65536);for(let e=1;e<65536;++e){if((31744&e)==31744)continue;let t=i.GxU.fromHalfFloat(e),n=Math.abs(t),a=n<=1?Math.pow(n,2.2):Math.pow(9.025013291561939,n-1);r[e]=U(t<0?-a:a)}}for(let i=0;i<64;++i)t[n+i]=r[U(e[i])]}function H(e){return new DataView(e.array.buffer,e.offset.value,e.size)}function R(e){let t=new Uint8Array(g(e.viewer.buffer.slice(e.offset.value,e.offset.value+e.size))),r=new Uint8Array(t.length);return y(t),v(t,r),new DataView(r.buffer)}function C(e){let t=F(e.array.slice(e.offset.value,e.offset.value+e.size)),r=new Uint8Array(t.length);return y(t),v(t,r),new DataView(r.buffer)}function M(e){let t=e.viewer,r={value:e.offset.value},i=new Uint16Array(e.columns*e.lines*(e.inputChannels.length*e.type)),n=new Uint8Array(8192),a=0,l=Array(e.inputChannels.length);for(let t=0,r=e.inputChannels.length;t<r;t++)l[t]={},l[t].start=a,l[t].end=l[t].start,l[t].nx=e.columns,l[t].ny=e.lines,l[t].size=e.type,a+=l[t].nx*l[t].ny*l[t].size;let o=N(t,r),s=N(t,r);if(s>=8192)throw Error("THREE.EXRLoader: Something is wrong with PIZ_COMPRESSION BITMAP_SIZE");if(o<=s)for(let e=0;e<s-o+1;e++)n[e+o]=k(t,r);let f=new Uint16Array(65536),u=function(e,t){let r=0;for(let i=0;i<65536;++i)(0==i||e[i>>3]&1<<(7&i))&&(t[r++]=i);let i=r-1;for(;r<65536;)t[r++]=0;return i}(n,f),h=z(t,r);m(e.array,t,r,h,i,a);for(let t=0;t<e.inputChannels.length;++t){let e=l[t];for(let r=0;r<l[t].size;++r)!function(e,t,r,i,n,a,l){let o,s,f=l<16384,u=r>n?n:r,h=1;for(;h<=u;)h<<=1;for(h>>=1,o=h,h>>=1;h>=1;){let l,u,m,y,v=(s=0)+a*(n-o),g=a*h,w=a*o,b=i*h,x=i*o;for(;s<=v;s+=w){let n=s,a=s+i*(r-o);for(;n<=a;n+=x){let r=n+b,i=n+g,a=i+b;f?(d(e[n+t],e[i+t]),l=c.a,m=c.b,d(e[r+t],e[a+t]),u=c.a,y=c.b,d(l,u),e[n+t]=c.a,e[r+t]=c.b,d(m,y)):(p(e[n+t],e[i+t]),l=c.a,m=c.b,p(e[r+t],e[a+t]),u=c.a,y=c.b,p(l,u),e[n+t]=c.a,e[r+t]=c.b,p(m,y)),e[i+t]=c.a,e[a+t]=c.b}if(r&h){let r=n+g;f?d(e[n+t],e[r+t]):p(e[n+t],e[r+t]),l=c.a,e[r+t]=c.b,e[n+t]=l}}if(n&h){let n=s,a=s+i*(r-o);for(;n<=a;n+=x){let r=n+b;f?d(e[n+t],e[r+t]):p(e[n+t],e[r+t]),l=c.a,e[r+t]=c.b,e[n+t]=l}}o=h,h>>=1}}(i,e.start+r,e.nx,e.size,e.ny,e.nx*e.size,u)}var y=a;for(let e=0;e<y;++e)i[e]=f[i[e]];let v=0,g=new Uint8Array(i.buffer.byteLength);for(let t=0;t<e.lines;t++)for(let t=0;t<e.inputChannels.length;t++){let e=l[t],r=e.nx*e.size,n=new Uint8Array(i.buffer,2*e.end,2*r);g.set(n,v),v+=2*r,e.end+=r}return new DataView(g.buffer)}function G(e){let t=F(e.array.slice(e.offset.value,e.offset.value+e.size)),r=new DataView(new ArrayBuffer(e.inputChannels.length*e.lines*e.columns*e.totalBytes)),i=0,n=0,a=[,,,,];for(let l=0;l<e.lines;l++)for(let l=0;l<e.inputChannels.length;l++){let o=0;switch(e.inputChannels[l].pixelType){case 1:a[0]=i,a[1]=a[0]+e.columns,i=a[1]+e.columns;for(let i=0;i<e.columns;++i)o+=t[a[0]++]<<8|t[a[1]++],r.setUint16(n,o,!0),n+=2;break;case 2:a[0]=i,a[1]=a[0]+e.columns,a[2]=a[1]+e.columns,i=a[2]+e.columns;for(let i=0;i<e.columns;++i)o+=t[a[0]++]<<24|t[a[1]++]<<16|t[a[2]++]<<8,r.setUint32(n,o,!0),n+=4}}return r}function _(e){let r=e.array,n=e.offset.value,a=e.columns,l=e.lines,o=e.inputChannels,s=e.totalBytes,f="B44A_COMPRESSION"===er.compression,u=new Uint8Array(l*a*s),h=new Uint16Array(16),c=0;for(let e=0;e<o.length;e++){let d=o[e],p=2*d.pixelType,m=Math.ceil(a/d.xSampling),y=Math.ceil(l/d.ySampling),v=1===d.xSampling&&1===d.ySampling;if(1!==d.pixelType){for(let e=0;e<y;e++)if(v){let t=e*a*s+c*a;for(let e=0;e<m*p;e++)u[t+e]=r[n++]}else n+=m*p;c+=p;continue}let g=Math.ceil(m/4),w=Math.ceil(y/4);for(let e=0;e<w;e++)for(let o=0;o<g;o++){if(f&&r[n+2]>=52){let e=r[n]<<8|r[n+1],t=32768&e?32767&e:65535&~e;h.fill(t),n+=3}else{let e=r[n]<<8|r[n+1],t=r[n+2]>>2,i=32<<t,a=e+((r[n+2]<<4|r[n+3]>>4)&63)*(1<<t)-i&65535,l=a+((r[n+3]<<2|r[n+4]>>6)&63)*(1<<t)-i&65535,o=l+(63&r[n+4])*(1<<t)-i&65535,s=e+(r[n+5]>>2&63)*(1<<t)-i&65535,f=a+((r[n+5]<<4|r[n+6]>>4)&63)*(1<<t)-i&65535,u=l+((r[n+6]<<2|r[n+7]>>6)&63)*(1<<t)-i&65535,c=o+(63&r[n+7])*(1<<t)-i&65535,d=s+(r[n+8]>>2&63)*(1<<t)-i&65535,p=f+((r[n+8]<<4|r[n+9]>>4)&63)*(1<<t)-i&65535,m=u+((r[n+9]<<2|r[n+10]>>6)&63)*(1<<t)-i&65535,y=c+(63&r[n+10])*(1<<t)-i&65535,v=d+(r[n+11]>>2&63)*(1<<t)-i&65535,g=p+((r[n+11]<<4|r[n+12]>>4)&63)*(1<<t)-i&65535,w=m+((r[n+12]<<2|r[n+13]>>6)&63)*(1<<t)-i&65535,b=y+(63&r[n+13])*(1<<t)-i&65535,x=[e,s,d,v,a,f,p,g,l,u,m,w,o,c,y,b];for(let e=0;e<16;e++)h[e]=32768&x[e]?32767&x[e]:65535&~x[e];n+=14}if(d.pLinear){if(null===t){t=new Uint16Array(65536);for(let e=0;e<65536;e++)if((31744&e)==31744||e>32768)t[e]=0;else{let r=i.GxU.fromHalfFloat(e);t[e]=r<=0?0:i.GxU.toHalfFloat(8*Math.log(r))}}for(let e=0;e<16;e++)h[e]=t[h[e]]}for(let t=0;t<4;t++){let r=4*e+t;if(!(r>=y))for(let e=0;e<4;e++){let i=4*o+e;if(i>=m)continue;let n=h[4*t+e];for(let e=0;e<d.ySampling;e++){let t=r*d.ySampling+e;if(!(t>=l))for(let e=0;e<d.xSampling;e++){let r=i*d.xSampling+e;if(r>=a)continue;let l=t*a*s+c*a+2*r;u[l]=255&n,u[l+1]=n>>8&255}}}}}c+=2}return new DataView(u.buffer)}function L(e){let t,r,n,a=e.viewer,l={value:e.offset.value},o=new Uint8Array(e.columns*e.lines*(e.inputChannels.length*e.type*2)),s={version:D(a,l),unknownUncompressedSize:D(a,l),unknownCompressedSize:D(a,l),acCompressedSize:D(a,l),dcCompressedSize:D(a,l),rleCompressedSize:D(a,l),rleUncompressedSize:D(a,l),rleRawSize:D(a,l),totalAcUncompressedCount:D(a,l),totalDcUncompressedCount:D(a,l),acCompression:D(a,l)};if(s.version<2)throw Error("THREE.EXRLoader: "+er.compression+" version "+s.version+" is unsupported");let f=[],u=N(a,l)-2;for(;u>0;){let e=O(a.buffer,l),t=k(a,l),r=t>>2&3,i=new Int8Array([(t>>4)-1])[0],n=k(a,l);f.push({name:e,index:i,type:n,compression:r}),u-=e.length+3}let h=er.channels,c=Array(e.inputChannels.length);for(let t=0;t<e.inputChannels.length;++t){let r=c[t]={},i=h[t];r.name=i.name,r.compression=0,r.decoded=!1,r.type=i.pixelType,r.pLinear=i.pLinear,r.width=e.columns,r.height=e.lines}let d={idx:[,,,]};for(let t=0;t<e.inputChannels.length;++t){let e=c[t],r=e.name.lastIndexOf("."),i=r>=0?e.name.substring(r+1):e.name;for(let r=0;r<f.length;++r){let n=f[r];i===n.name&&e.type===n.type&&(e.compression=n.compression,n.index>=0&&(d.idx[n.index]=t),e.offset=t)}}if(s.acCompressedSize>0)switch(s.acCompression){case 0:t=new Uint16Array(s.totalAcUncompressedCount),m(e.array,a,l,s.acCompressedSize,t,s.totalAcUncompressedCount);break;case 1:t=new Uint16Array(F(e.array.slice(l.value,l.value+s.totalAcUncompressedCount)).buffer),l.value+=s.totalAcUncompressedCount}s.dcCompressedSize>0&&(r=new Uint16Array(C({array:e.array,offset:l,size:s.dcCompressedSize}).buffer),l.value+=s.dcCompressedSize),s.rleRawSize>0&&(n=g(F(e.array.slice(l.value,l.value+s.rleCompressedSize)).buffer),l.value+=s.rleCompressedSize);let p=0,y=Array(c.length);for(let e=0;e<y.length;++e)y[e]=[];for(let t=0;t<e.lines;++t)for(let t=0;t<c.length;++t)y[t].push(p),p+=c[t].width*e.type*2;void 0!==d.idx[0]&&c[d.idx[0]]&&function(e,t,r,n,a,l){let o=new DataView(l.buffer),s=r[e.idx[0]].width,f=r[e.idx[0]].height,u=Math.floor(s/8),h=Math.ceil(s/8),c=Math.ceil(f/8),d=s-(h-1)*8,p=f-(c-1)*8,m={value:0},y=[,,,],v=[,,,],g=[,,,],E=[,,,],S=[,,,];for(let r=0;r<3;++r)S[r]=t[e.idx[r]],y[r]=r<1?0:y[r-1]+h*c,v[r]=new Float32Array(64),g[r]=new Uint16Array(64),E[r]=new Uint16Array(64*h);for(let t=0;t<c;++t){let i=8;t==c-1&&(i=p);let l=8;for(let e=0;e<h;++e){e==h-1&&(l=d);for(let e=0;e<3;++e)g[e].fill(0),g[e][0]=a[y[e]++],w(m,n,g[e]),b(g[e],v[e]),x(v[e]);var U=v;for(let e=0;e<64;++e){let t=U[0][e],r=U[1][e],i=U[2][e];U[0][e]=t+1.5747*i,U[1][e]=t-.1873*r-.4682*i,U[2][e]=t+1.8556*r}for(let t=0;t<3;++t)A(v[t],E[t],64*e)}let s=0;for(let n=0;n<3;++n){let a=r[e.idx[n]].type;for(let e=8*t;e<8*t+i;++e){s=S[n][e];for(let t=0;t<u;++t){let r=64*t+(7&e)*8;o.setUint16(s+0*a,E[n][r+0],!0),o.setUint16(s+2*a,E[n][r+1],!0),o.setUint16(s+4*a,E[n][r+2],!0),o.setUint16(s+6*a,E[n][r+3],!0),o.setUint16(s+8*a,E[n][r+4],!0),o.setUint16(s+10*a,E[n][r+5],!0),o.setUint16(s+12*a,E[n][r+6],!0),o.setUint16(s+14*a,E[n][r+7],!0),s+=16*a}}if(u!=h)for(let e=8*t;e<8*t+i;++e){let t=S[n][e]+8*u*2*a,r=64*u+(7&e)*8;for(let e=0;e<l;++e)o.setUint16(t+2*e*a,E[n][r+e],!0)}}}let H=new Uint16Array(s);o=new DataView(l.buffer);for(let t=0;t<3;++t){r[e.idx[t]].decoded=!0;let n=r[e.idx[t]].type;if(2==r[t].type)for(let e=0;e<f;++e){let r=S[t][e];for(let e=0;e<s;++e)H[e]=o.getUint16(r+2*e*n,!0);for(let e=0;e<s;++e)o.setFloat32(r+2*e*n,i.GxU.fromHalfFloat(H[e]),!0)}}}(d,y,c,t,r,o);for(let i=0;i<c.length;++i){let a=c[i];if(!a.decoded)switch(a.compression){case 2:let l=0,s=0;for(let t=0;t<e.lines;++t){let e=y[i][l];for(let t=0;t<a.width;++t){for(let t=0;t<2*a.type;++t)o[e++]=n[s+t*a.width*a.height];s++}l++}break;case 1:!function(e,t,r,i,n,a){let l=new DataView(a.buffer),o=r[e],s=o.width,f=o.height,u=Math.ceil(s/8),h=Math.ceil(f/8),c=Math.floor(s/8),d=s-(u-1)*8,p=f-(h-1)*8,m={value:0},y=0,v=new Float32Array(64),g=new Uint16Array(64),E=new Uint16Array(64*u);for(let r=0;r<h;++r){let a=8;r==h-1&&(a=p);for(let e=0;e<u;++e)g.fill(0),g[0]=n[y++],w(m,i,g),b(g,v),x(v),A(v,E,64*e);for(let i=8*r;i<8*r+a;++i){let r=t[e][i];for(let e=0;e<c;++e){let t=64*e+(7&i)*8;for(let e=0;e<8;++e)l.setUint16(r+2*e*o.type,E[t+e],!0);r+=16*o.type}if(u!=c){let e=64*c+(7&i)*8;for(let t=0;t<d;++t)l.setUint16(r+2*t*o.type,E[e+t],!0)}}}o.decoded=!0}(i,y,c,t,r,o);break;default:throw Error("THREE.EXRLoader: unsupported channel compression")}}return new DataView(o.buffer)}function O(e,t){let r=new Uint8Array(e),i=0;for(;0!=r[t.value+i];)i+=1;let n=new TextDecoder().decode(r.slice(t.value,t.value+i));return t.value=t.value+i+1,n}function T(e,t){let r=e.getInt32(t.value,!0);return t.value=t.value+4,r}function z(e,t){let r=e.getUint32(t.value,!0);return t.value=t.value+4,r}function P(e,t){let r=e[t.value];return t.value=t.value+1,r}function k(e,t){let r=e.getUint8(t.value);return t.value=t.value+1,r}let D=function(e,t){let r=Number(e.getBigInt64(t.value,!0));return t.value+=8,r};function B(e,t){let r=e.getFloat32(t.value,!0);return t.value+=4,r}function I(e,t){return i.GxU.toHalfFloat(B(e,t))}function N(e,t){let r=e.getUint16(t.value,!0);return t.value+=2,r}function W(e,t){return i.GxU.fromHalfFloat(N(e,t))}function V(e,t,r,i){let n=Array(e);for(let a=0;a<e;a++){let e=1<<a,l=t/e|0;"ROUND_UP"==i&&l*e<t&&(l+=1);let o=Math.max(l,1);n[a]=(o+r-1)/r|0}return n}function X(){let e=this.offset,t={value:0};for(let r=0;r<this.tileCount;r++){let r=T(this.viewer,e),i=T(this.viewer,e);e.value+=8,this.size=z(this.viewer,e);let n=r*this.blockWidth,a=i*this.blockHeight;this.columns=n+this.blockWidth>this.width?this.width-n:this.blockWidth,this.lines=a+this.blockHeight>this.height?this.height-a:this.blockHeight;let l=this.columns*this.totalBytes,o=this.size<this.lines*l?this.uncompress(this):H(this);e.value+=this.size;for(let e=0;e<this.lines;e++){let r=e*this.columns*this.totalBytes;for(let i=0;i<this.inputChannels.length;i++){let l=er.channels[i].name,s=this.channelByteOffsets[l]*this.columns,f=this.decodeChannels[l];if(void 0===f)continue;t.value=r+s;let u=(this.height-(1+a+e))*this.outLineWidth;for(let e=0;e<this.columns;e++){let r=u+(e+n)*this.outputChannels+f;this.byteArray[r]=this.getter(o,t)}}}}}function Y(){let e=this.offset,t={value:0};for(let r=0;r<this.height/this.blockHeight;r++){let r=T(this.viewer,e)-er.dataWindow.yMin;this.size=z(this.viewer,e),this.lines=r+this.blockHeight>this.height?this.height-r:this.blockHeight;let i=this.columns*this.totalBytes,n=this.size<this.lines*i?this.uncompress(this):H(this);e.value+=this.size;for(let e=0;e<this.lines;e++){let a=r+e,l=e*i,o=(this.height-1-a)*this.outLineWidth;for(let e=0;e<this.inputChannels.length;e++){let r=er.channels[e].name,i=this.channelByteOffsets[r]*this.columns,a=this.decodeChannels[r];if(void 0!==a){t.value=l+i;for(let e=0;e<this.columns;e++){let r=o+e*this.outputChannels+a;this.byteArray[r]=this.getter(n,t)}}}}}}function q(){let e=this.chunkOffsets,t={value:0};for(let r=0;r<e.length;r++){let i={value:e[r]};i.value+=4;let n=T(this.viewer,i)-er.dataWindow.yMin;this.size=z(this.viewer,i),this.lines=n+this.blockHeight>this.height?this.height-n:this.blockHeight;let a=this.columns*this.totalBytes,l=this.size<this.lines*a,o=this.offset;this.offset=i;let s=l?this.uncompress(this):H(this);this.offset=o;for(let e=0;e<this.lines;e++){let r=n+e,i=e*a,l=(this.height-1-r)*this.outLineWidth;for(let e=0;e<this.inputChannels.length;e++){let r=er.channels[e].name,n=this.channelByteOffsets[r]*this.columns,a=this.decodeChannels[r];if(void 0!==a){t.value=i+n;for(let e=0;e<this.columns;e++){let r=l+e*this.outputChannels+a;this.byteArray[r]=this.getter(s,t)}}}}}}function j(e,t,r,i){if(0===r)return null;let n=e.slice(t,t+r);switch(i){case"NO_COMPRESSION":return new DataView(n.buffer,n.byteOffset,n.byteLength);case"RLE_COMPRESSION":{let e=new Uint8Array(g(n.buffer.slice(n.byteOffset,n.byteOffset+n.byteLength))),t=new Uint8Array(e.length);return y(e),v(e,t),new DataView(t.buffer)}case"ZIPS_COMPRESSION":{let e=F(n),t=new Uint8Array(e.length);return y(e),v(e,t),new DataView(t.buffer)}default:throw Error("THREE.EXRLoader: "+i+" is unsupported for deep data")}}function Z(){let e=this.chunkOffsets,t=this.width,r=this.height,n=this.deepChannels,a=er.compression,l=this.multiPart,o=this.decodeChannels,s=this.outputChannels,f=this.byteArray instanceof Uint16Array,u=-1;for(let e=0;e<n.length;e++)if("A"===n[e].name){u=e;break}for(let h=0;h<e.length;h++){let c={value:e[h]};l&&(c.value+=4);let d=T(this.viewer,c)-er.dataWindow.yMin,p=D(this.viewer,c),m=D(this.viewer,c);D(this.viewer,c);let y=j(this.array,c.value,p,a);if(c.value+=p,null===y)continue;let v=new Uint32Array(t);for(let e=0;e<t;e++)v[e]=y.getUint32(4*e,!0);let g=v[t-1];if(0===g){c.value+=m;continue}let w=j(this.array,c.value,m,a),b=[],x=0;for(let e=0;e<n.length;e++)b.push(x),x+=g*n[e].bytesPerSample;let E=(r-1-d)*this.outLineWidth;for(let e=0;e<t;e++){let t=0===e?0:v[e-1],r=v[e]-t;if(0===r)continue;let a=new Float32Array(s),l=0;for(let e=0;e<r;e++){let r=t+e,s=1-l;if(s<=0)break;let f=1;if(u>=0){let e=n[u].bytesPerSample,t=b[u]+r*e;f=2===e?i.GxU.fromHalfFloat(w.getUint16(t,!0)):w.getFloat32(t,!0)}for(let e=0;e<n.length;e++){let t=n[e],l=o[t.name];if(void 0===l)continue;let f=t.bytesPerSample,u=b[e]+r*f,h=2===f?i.GxU.fromHalfFloat(w.getUint16(u,!0)):w.getFloat32(u,!0);a[l]+=h*s}l+=f*s}void 0!==o.A&&(a[o.A]=l);let h=E+e*s;for(let e=0;e<s;e++)this.byteArray[h+e]=f?i.GxU.toHalfFloat(a[e]):a[e]}}}function Q(e,t,r){let i={},n=!1;for(;;){let a=O(t,r);if(""===a)break;n=!0;let l=O(t,r),o=z(e,r),s=function(e,t,r,i,n){if("string"===i||"stringvector"===i||"iccProfile"===i){let e=new TextDecoder().decode(new Uint8Array(t).slice(r.value,r.value+n));return r.value=r.value+n,e}if("chlist"===i)return function(e,t,r,i){let n=r.value,a=[];for(;r.value<n+i-1;){let i=O(t,r),n=T(e,r),l=k(e,r);r.value+=3;let o=T(e,r),s=T(e,r);a.push({name:i,pixelType:n,pLinear:l,xSampling:o,ySampling:s})}return r.value+=1,a}(e,t,r,n);if("chromaticities"===i)return function(e,t){let r=B(e,t),i=B(e,t),n=B(e,t),a=B(e,t),l=B(e,t),o=B(e,t);return{redX:r,redY:i,greenX:n,greenY:a,blueX:l,blueY:o,whiteX:B(e,t),whiteY:B(e,t)}}(e,r);if("compression"===i)return["NO_COMPRESSION","RLE_COMPRESSION","ZIPS_COMPRESSION","ZIP_COMPRESSION","PIZ_COMPRESSION","PXR24_COMPRESSION","B44_COMPRESSION","B44A_COMPRESSION","DWAA_COMPRESSION","DWAB_COMPRESSION"][k(e,r)];if("box2i"===i){let t=T(e,r),i=T(e,r);return{xMin:t,yMin:i,xMax:T(e,r),yMax:T(e,r)}}else if("envmap"===i)return["ENVMAP_LATLONG","ENVMAP_CUBE"][k(e,r)];else if("tiledesc"===i){let t=z(e,r),i=z(e,r),n=k(e,r);return{xSize:t,ySize:i,levelMode:["ONE_LEVEL","MIPMAP_LEVELS","RIPMAP_LEVELS"][15&n],roundingMode:["ROUND_DOWN","ROUND_UP"][n>>4]}}else if("lineOrder"===i)return["INCREASING_Y","DECREASING_Y","RANDOM_Y"][k(e,r)];else if("float"===i)return B(e,r);else if("v2f"===i)return[B(e,r),B(e,r)];else if("v3f"===i){let t=B(e,r);return[t,B(e,r),B(e,r)]}else if("int"===i)return T(e,r);else if("rational"===i)return[T(e,r),z(e,r)];else if("timecode"===i)return[z(e,r),z(e,r)];else return"preview"===i||"deepImageState"===i||"idmanifest"===i?(r.value+=n,"skipped"):(r.value+=n,void 0)}(e,t,r,l,o);void 0===s?console.warn(`THREE.EXRLoader: Skipped unknown header attribute type '${l}'.`):i[a]=s}return n?i:null}let $={value:0},J=new DataView(e),K=new Uint8Array(e),ee=function(e,t,r){if(0x1312f76!=e.getUint32(0,!0))throw Error("THREE.EXRLoader: Provided file doesn't appear to be in OpenEXR format.");let i=e.getUint8(4),n=e.getUint8(5),a={singleTile:!!(2&n),longName:!!(4&n),deepFormat:!!(8&n),multiPart:!!(16&n)};r.value=8;let l=[];if(a.multiPart){for(;;){let n=Q(e,t,r);if(null===n)break;n.version=i,n.spec=a,l.push(n)}if(0===l.length)throw Error("THREE.EXRLoader: No valid part headers found.")}else{let n=Q(e,t,r);n.version=i,n.spec=a,l.push(n)}return l}(J,e,$),et=Math.max(0,Math.min(this.part,ee.length-1)),er=ee[et];if(er.spec.multiPart||er.spec.deepFormat)for(let e=0;e<ee.length;e++){let t=ee[e].chunkCount;if(e===et){er._chunkOffsets=[];for(let e=0;e<t;e++)er._chunkOffsets.push(D(J,$))}else for(let e=0;e<t;e++)D(J,$)}let ei=function(e,t,r,n,a,l){let o={size:0,viewer:t,array:r,offset:n,width:e.dataWindow.xMax-e.dataWindow.xMin+1,height:e.dataWindow.yMax-e.dataWindow.yMin+1,inputChannels:e.channels,channelByteOffsets:{},shouldExpand:!1,yCbCr:!1,totalBytes:null,columns:null,lines:null,type:null,uncompress:null,getter:null,format:null,colorSpace:i.Zr2};switch(e.compression){case"NO_COMPRESSION":o.blockHeight=1,o.uncompress=H;break;case"RLE_COMPRESSION":o.blockHeight=1,o.uncompress=R;break;case"ZIPS_COMPRESSION":o.blockHeight=1,o.uncompress=C;break;case"ZIP_COMPRESSION":o.blockHeight=16,o.uncompress=C;break;case"PIZ_COMPRESSION":o.blockHeight=32,o.uncompress=M;break;case"PXR24_COMPRESSION":o.blockHeight=16,o.uncompress=G;break;case"B44_COMPRESSION":case"B44A_COMPRESSION":o.blockHeight=32,o.uncompress=_;break;case"DWAA_COMPRESSION":o.blockHeight=32,o.uncompress=L;break;case"DWAB_COMPRESSION":o.blockHeight=256,o.uncompress=L;break;default:throw Error("THREE.EXRLoader: "+e.compression+" is unsupported")}let s={};for(let t of e.channels)switch(t.name){case"BY":case"RY":case"Y":case"R":case"G":case"B":case"A":s[t.name]=!0,o.type=t.pixelType}let f=!1,u=!1;if(s.Y&&s.RY&&s.BY)o.outputChannels=4,o.yCbCr=!0;else if(s.R&&s.G&&s.B)o.outputChannels=4;else if(s.Y)o.outputChannels=1;else throw Error("THREE.EXRLoader: file contains unsupported data channels.");switch(o.outputChannels){case 4:l==i.GWd?(f=!s.A,o.format=i.GWd,o.colorSpace=i.Zr2,o.outputChannels=4,o.decodeChannels={R:0,G:1,B:2,A:3}):l==i.paN?(o.format=i.paN,o.colorSpace=i.Zr2,o.outputChannels=2,o.decodeChannels={R:0,G:1}):l==i.VT0?(o.format=i.VT0,o.colorSpace=i.Zr2,o.outputChannels=1,o.decodeChannels={R:0}):u=!0;break;case 1:l==i.GWd?(f=!0,o.format=i.GWd,o.colorSpace=i.Zr2,o.outputChannels=4,o.shouldExpand=!0,o.decodeChannels={Y:0}):l==i.paN?(o.format=i.paN,o.colorSpace=i.Zr2,o.outputChannels=2,o.shouldExpand=!0,o.decodeChannels={Y:0}):l==i.VT0?(o.format=i.VT0,o.colorSpace=i.Zr2,o.outputChannels=1,o.decodeChannels={Y:0}):u=!0;break;default:u=!0}if(u)throw Error("THREE.EXRLoader: invalid output format for specified file.");if(o.yCbCr&&(o.format=i.GWd,o.outputChannels=4,o.decodeChannels={Y:0,RY:1,BY:2},f=!0),1==o.type)switch(a){case i.RQf:o.getter=W;break;case i.ix0:o.getter=N}else if(2==o.type)switch(a){case i.RQf:o.getter=B;break;case i.ix0:o.getter=I}else throw Error("THREE.EXRLoader: unsupported pixelType "+o.type+" for "+e.compression+".");o.columns=o.width;let h=o.width*o.height*o.outputChannels;switch(a){case i.RQf:o.byteArray=new Float32Array(h),f&&o.byteArray.fill(1,0,h);break;case i.ix0:o.byteArray=new Uint16Array(h),f&&o.byteArray.fill(15360,0,h);break;default:console.error("THREE.EXRLoader: unsupported type: ",a)}let c=0;for(let t of e.channels)void 0!==o.decodeChannels[t.name]&&(o.channelByteOffsets[t.name]=c),c+=2*t.pixelType;if(o.totalBytes=c,o.outLineWidth=o.width*o.outputChannels,e.spec.deepFormat){o.deepChannels=[];let t=0;for(let r of e.channels){let e=0===r.pixelType?4:2*r.pixelType;o.deepChannels.push({name:r.name,pixelType:r.pixelType,bytesPerSample:e}),t+=e}o.deepBytesPerSample=t,o.chunkOffsets=e._chunkOffsets,o.multiPart=e.spec.multiPart,o.decode=Z.bind(o)}else if(e.spec.singleTile){o.blockHeight=e.tiles.ySize,o.blockWidth=e.tiles.xSize;let r=function(e,t,r){let i=0;switch(e.levelMode){case"ONE_LEVEL":i=1;break;case"MIPMAP_LEVELS":i=function(e,t){let r=Math.log2(e);return"ROUND_DOWN"==t?Math.floor(r):Math.ceil(r)}(Math.max(t,r),e.roundingMode)+1;break;case"RIPMAP_LEVELS":throw Error("THREE.EXRLoader: RIPMAP_LEVELS tiles currently unsupported.")}return i}(e.tiles,o.width,o.height),i=V(r,o.width,e.tiles.xSize,e.tiles.roundingMode),a=V(r,o.height,e.tiles.ySize,e.tiles.roundingMode);o.tileCount=i[0]*a[0];for(let e=0;e<r;e++)for(let r=0;r<a[e];r++)for(let r=0;r<i[e];r++)D(t,n);o.decode=X.bind(o)}else if(e.spec.multiPart)o.blockWidth=o.width,o.chunkOffsets=e._chunkOffsets,o.decode=q.bind(o);else{o.blockWidth=o.width;let e=Math.ceil(o.height/o.blockHeight);for(let r=0;r<e;r++)D(t,n);o.decode=Y.bind(o)}return o}(er,J,K,$,this.type,this.outputFormat);if(ei.decode(),ei.shouldExpand){let e=ei.byteArray;if(this.outputFormat==i.GWd)for(let t=0;t<e.length;t+=4)e[t+2]=e[t+1]=e[t];else if(this.outputFormat==i.paN)for(let t=0;t<e.length;t+=2)e[t+1]=e[t]}if(ei.yCbCr){let e=ei.byteArray,t=ei.width*ei.height;if(this.type===i.ix0)for(let r=0;r<t;r++){let t=4*r,n=i.GxU.fromHalfFloat(e[t]),a=i.GxU.fromHalfFloat(e[t+1]),l=i.GxU.fromHalfFloat(e[t+2]),o=(1+a)*n,s=(1+l)*n,f=(n-.2126*o-.0722*s)/.7152;e[t]=i.GxU.toHalfFloat(Math.max(0,o)),e[t+1]=i.GxU.toHalfFloat(Math.max(0,f)),e[t+2]=i.GxU.toHalfFloat(Math.max(0,s))}else for(let r=0;r<t;r++){let t=4*r,i=e[t],n=e[t+1],a=e[t+2],l=(1+n)*i,o=(1+a)*i;e[t]=Math.max(0,l),e[t+1]=Math.max(0,(i-.2126*l-.0722*o)/.7152),e[t+2]=Math.max(0,o)}}return{header:er,width:ei.width,height:ei.height,data:ei.byteArray,format:ei.format,colorSpace:ei.colorSpace,type:this.type,minFilter:i.k6q,magFilter:i.k6q,generateMipmaps:!1,flipY:!1}}setDataType(e){return this.type=e,this}setOutputFormat(e){return this.outputFormat=e,this}setPart(e){return this.part=e,this}}},39486:(e,t,r)=>{r.d(t,{G:()=>a});var i=r(63317),n=r(71646);i.UniformsLib.line={worldUnits:{value:1},linewidth:{value:1},resolution:{value:new n.I9Y},dashOffset:{value:0},dashScale:{value:1},dashSize:{value:1},gapSize:{value:1}},i.ShaderLib.line={uniforms:n.LlO.merge([i.UniformsLib.common,i.UniformsLib.fog,i.UniformsLib.line]),vertexShader:`
		#include <common>
		#include <color_pars_vertex>
		#include <fog_pars_vertex>
		#include <logdepthbuf_pars_vertex>
		#include <clipping_planes_pars_vertex>

		uniform float linewidth;
		uniform vec2 resolution;

		attribute vec3 instanceStart;
		attribute vec3 instanceEnd;

		attribute vec3 instanceColorStart;
		attribute vec3 instanceColorEnd;

		#ifdef WORLD_UNITS

			varying vec4 worldPos;
			varying vec3 worldStart;
			varying vec3 worldEnd;

			#ifdef USE_DASH

				varying vec2 vUv;

			#endif

		#else

			varying vec2 vUv;

		#endif

		#ifdef USE_DASH

			uniform float dashScale;
			attribute float instanceDistanceStart;
			attribute float instanceDistanceEnd;
			varying float vLineDistance;

		#endif

		float trimSegmentAlpha( const in vec4 start, const in vec4 end ) {

			// compute the interpolation factor needed to trim the segment so it terminates
			// between the camera plane and the near plane

			// conservative estimate of the near plane
			float a = projectionMatrix[ 2 ][ 2 ]; // 3nd entry in 3th column
			float b = projectionMatrix[ 3 ][ 2 ]; // 3nd entry in 4th column

			// we need different nearEstimate formula for reversed and default depth buffer
			// a is positive with a reversed depth buffer so it can be used for controlling the code flow
			float nearEstimate = ( a > 0.0 ) ? ( - b / ( a + 1.0 ) ) : ( - 0.5 * b / a );

			return ( nearEstimate - start.z ) / ( end.z - start.z );

		}

		void main() {

			#ifdef USE_COLOR

				vColor.xyz = ( position.y < 0.5 ) ? instanceColorStart : instanceColorEnd;

			#endif

			float aspect = resolution.x / resolution.y;

			// camera space
			vec4 start = modelViewMatrix * vec4( instanceStart, 1.0 );
			vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );

			#ifdef USE_DASH

				float lineDistanceStart = dashScale * instanceDistanceStart;
				float lineDistanceEnd = dashScale * instanceDistanceEnd;

			#endif

			#ifdef WORLD_UNITS

				worldStart = start.xyz;
				worldEnd = end.xyz;

			#else

				vUv = uv;

			#endif

			// special case for perspective projection, and segments that terminate either in, or behind, the camera plane
			// clearly the gpu firmware has a way of addressing this issue when projecting into ndc space
			// but we need to perform ndc-space calculations in the shader, so we must address this issue directly
			// perhaps there is a more elegant solution -- WestLangley

			bool perspective = ( projectionMatrix[ 2 ][ 3 ] == - 1.0 ); // 4th entry in the 3rd column

			if ( perspective ) {

				if ( start.z < 0.0 && end.z >= 0.0 ) {

					float alpha = trimSegmentAlpha( start, end );
					end.xyz = mix( start.xyz, end.xyz, alpha );

					#ifdef USE_DASH

						lineDistanceEnd = mix( lineDistanceStart, lineDistanceEnd, alpha );

					#endif

				} else if ( end.z < 0.0 && start.z >= 0.0 ) {

					float alpha = trimSegmentAlpha( end, start );
					start.xyz = mix( end.xyz, start.xyz, alpha );

					#ifdef USE_DASH

						lineDistanceStart = mix( lineDistanceEnd, lineDistanceStart, alpha );

					#endif

				}

			}

			#ifdef USE_DASH

				vLineDistance = ( position.y < 0.5 ) ? lineDistanceStart : lineDistanceEnd;
				vUv = uv;

			#endif

			// clip space
			vec4 clipStart = projectionMatrix * start;
			vec4 clipEnd = projectionMatrix * end;

			// ndc space
			vec3 ndcStart = clipStart.xyz / clipStart.w;
			vec3 ndcEnd = clipEnd.xyz / clipEnd.w;

			// direction
			vec2 dir = ndcEnd.xy - ndcStart.xy;

			// account for clip-space aspect ratio
			dir.x *= aspect;
			dir = normalize( dir );

			#ifdef WORLD_UNITS

				vec3 worldDir = normalize( end.xyz - start.xyz );
				vec3 tmpFwd = perspective ? normalize( mix( start.xyz, end.xyz, 0.5 ) ) : vec3( 0.0, 0.0, - 1.0 );
				vec3 worldUp = normalize( cross( worldDir, tmpFwd ) );
				vec3 worldFwd = cross( worldDir, worldUp );
				worldPos = position.y < 0.5 ? start: end;

				// height offset
				float hw = linewidth * 0.5;
				worldPos.xyz += position.x < 0.0 ? hw * worldUp : - hw * worldUp;

				// don't extend the line if we're rendering dashes because we
				// won't be rendering the endcaps
				#ifndef USE_DASH

					// cap extension
					worldPos.xyz += position.y < 0.5 ? - hw * worldDir : hw * worldDir;

					// add width to the box
					worldPos.xyz += worldFwd * hw;

					// endcaps
					if ( position.y > 1.0 || position.y < 0.0 ) {

						worldPos.xyz -= worldFwd * 2.0 * hw;

					}

				#endif

				// project the worldpos
				vec4 clip = projectionMatrix * worldPos;

				// shift the depth of the projected points so the line
				// segments overlap neatly
				vec3 clipPose = ( position.y < 0.5 ) ? ndcStart : ndcEnd;

				// only shift the depth of vertices in front of the camera (#35137)
				if ( clip.w > 0.0 ) clip.z = clipPose.z * clip.w;

			#else

				vec2 offset = vec2( dir.y, - dir.x );
				// undo aspect ratio adjustment
				dir.x /= aspect;
				offset.x /= aspect;

				// sign flip
				if ( position.x < 0.0 ) offset *= - 1.0;

				// endcaps
				if ( position.y < 0.0 ) {

					offset += - dir;

				} else if ( position.y > 1.0 ) {

					offset += dir;

				}

				// adjust for linewidth
				offset *= linewidth;

				// adjust for clip-space to screen-space conversion // maybe resolution should be based on viewport ...
				offset /= resolution.y;

				// select end
				vec4 clip = ( position.y < 0.5 ) ? clipStart : clipEnd;

				// back to clip space
				offset *= clip.w;

				clip.xy += offset;

			#endif

			gl_Position = clip;

			vec4 mvPosition = ( position.y < 0.5 ) ? start : end; // this is an approximation

			#include <logdepthbuf_vertex>
			#include <clipping_planes_vertex>
			#include <fog_vertex>

		}
		`,fragmentShader:`
		uniform vec3 diffuse;
		uniform float opacity;
		uniform float linewidth;

		#ifdef USE_DASH

			uniform float dashOffset;
			uniform float dashSize;
			uniform float gapSize;

		#endif

		varying float vLineDistance;

		#ifdef WORLD_UNITS

			varying vec4 worldPos;
			varying vec3 worldStart;
			varying vec3 worldEnd;

			#ifdef USE_DASH

				varying vec2 vUv;

			#endif

		#else

			varying vec2 vUv;

		#endif

		#include <common>
		#include <color_pars_fragment>
		#include <fog_pars_fragment>
		#include <logdepthbuf_pars_fragment>
		#include <clipping_planes_pars_fragment>

		vec2 closestLineToLine(vec3 p1, vec3 p2, vec3 p3, vec3 p4) {

			float mua;
			float mub;

			vec3 p13 = p1 - p3;
			vec3 p43 = p4 - p3;

			vec3 p21 = p2 - p1;

			float d1343 = dot( p13, p43 );
			float d4321 = dot( p43, p21 );
			float d1321 = dot( p13, p21 );
			float d4343 = dot( p43, p43 );
			float d2121 = dot( p21, p21 );

			float denom = d2121 * d4343 - d4321 * d4321;

			float numer = d1343 * d4321 - d1321 * d4343;

			mua = numer / denom;
			mua = clamp( mua, 0.0, 1.0 );
			mub = ( d1343 + d4321 * ( mua ) ) / d4343;
			mub = clamp( mub, 0.0, 1.0 );

			return vec2( mua, mub );

		}

		void main() {

			float alpha = opacity;
			vec4 diffuseColor = vec4( diffuse, alpha );

			#include <clipping_planes_fragment>

			#ifdef USE_DASH

				if ( vUv.y < - 1.0 || vUv.y > 1.0 ) discard; // discard endcaps

				if ( mod( vLineDistance + dashOffset, dashSize + gapSize ) > dashSize ) discard; // todo - FIX

			#endif

			#ifdef WORLD_UNITS

				float len;

				if ( isOrthographic ) {

					// View rays are parallel to the z axis so the distance reduces to camera-space XY
					vec2 lineDir = worldEnd.xy - worldStart.xy;
					float t = clamp( dot( worldPos.xy - worldStart.xy, lineDir ) / dot( lineDir, lineDir ), 0.0, 1.0 );
					len = length( worldStart.xy + lineDir * t - worldPos.xy );

				} else {

					// Find the closest points on the view ray and the line segment
					vec3 rayEnd = normalize( worldPos.xyz ) * 1e5;
					vec3 lineDir = worldEnd - worldStart;
					vec2 params = closestLineToLine( worldStart, worldEnd, vec3( 0.0, 0.0, 0.0 ), rayEnd );

					vec3 p1 = worldStart + lineDir * params.x;
					vec3 p2 = rayEnd * params.y;
					vec3 delta = p1 - p2;
					len = length( delta );

				}

				float norm = len / linewidth;

				#ifndef USE_DASH

					#ifdef USE_ALPHA_TO_COVERAGE

						float dnorm = fwidth( norm );
						alpha = 1.0 - smoothstep( 0.5 - dnorm, 0.5 + dnorm, norm );

					#else

						if ( norm > 0.5 ) {

							discard;

						}

					#endif

				#endif

			#else

				#ifdef USE_ALPHA_TO_COVERAGE

					// artifacts appear on some hardware if a derivative is taken within a conditional
					float a = vUv.x;
					float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
					float len2 = a * a + b * b;
					float dlen = fwidth( len2 );

					if ( abs( vUv.y ) > 1.0 ) {

						alpha = 1.0 - smoothstep( 1.0 - dlen, 1.0 + dlen, len2 );

					}

				#else

					if ( abs( vUv.y ) > 1.0 ) {

						float a = vUv.x;
						float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
						float len2 = a * a + b * b;

						if ( len2 > 1.0 ) discard;

					}

				#endif

			#endif

			#include <logdepthbuf_fragment>
			#include <color_fragment>

			gl_FragColor = vec4( diffuseColor.rgb, alpha );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>
			#include <fog_fragment>
			#include <premultiplied_alpha_fragment>

		}
		`};class a extends n.BKk{constructor(e){super({type:"LineMaterial",uniforms:n.LlO.clone(i.ShaderLib.line.uniforms),vertexShader:i.ShaderLib.line.vertexShader,fragmentShader:i.ShaderLib.line.fragmentShader,clipping:!0}),this.isLineMaterial=!0,this.setValues(e)}get color(){return this.uniforms.diffuse.value}set color(e){this.uniforms.diffuse.value=e}get worldUnits(){return"WORLD_UNITS"in this.defines}set worldUnits(e){!0===e!==this.worldUnits&&(this.needsUpdate=!0),!0===e?this.defines.WORLD_UNITS="":delete this.defines.WORLD_UNITS}get linewidth(){return this.uniforms.linewidth.value}set linewidth(e){this.uniforms.linewidth&&(this.uniforms.linewidth.value=e)}get dashed(){return"USE_DASH"in this.defines}set dashed(e){!0===e!==this.dashed&&(this.needsUpdate=!0),!0===e?this.defines.USE_DASH="":delete this.defines.USE_DASH}get dashScale(){return this.uniforms.dashScale.value}set dashScale(e){this.uniforms.dashScale.value=e}get dashSize(){return this.uniforms.dashSize.value}set dashSize(e){this.uniforms.dashSize.value=e}get dashOffset(){return this.uniforms.dashOffset.value}set dashOffset(e){this.uniforms.dashOffset.value=e}get gapSize(){return this.uniforms.gapSize.value}set gapSize(e){this.uniforms.gapSize.value=e}get opacity(){return this.uniforms.opacity.value}set opacity(e){this.uniforms&&(this.uniforms.opacity.value=e)}get resolution(){return this.uniforms.resolution.value}set resolution(e){this.uniforms.resolution.value.copy(e)}get alphaToCoverage(){return"USE_ALPHA_TO_COVERAGE"in this.defines}set alphaToCoverage(e){this.defines&&(!0===e!==this.alphaToCoverage&&(this.needsUpdate=!0),!0===e?this.defines.USE_ALPHA_TO_COVERAGE="":delete this.defines.USE_ALPHA_TO_COVERAGE)}}},42389:(e,t,r)=>{r.d(t,{n:()=>l});var i=r(71646);let n=new i.NRn,a=new i.Pq0;class l extends i.CmU{constructor(){super(),this.isLineSegmentsGeometry=!0,this.type="LineSegmentsGeometry",this.setIndex([0,2,1,2,3,1,2,4,3,4,5,3,4,6,5,6,7,5]),this.setAttribute("position",new i.qtW([-1,2,0,1,2,0,-1,1,0,1,1,0,-1,0,0,1,0,0,-1,-1,0,1,-1,0],3)),this.setAttribute("uv",new i.qtW([-1,2,1,2,-1,1,1,1,-1,-1,1,-1,-1,-2,1,-2],2))}applyMatrix4(e){let t=this.attributes.instanceStart,r=this.attributes.instanceEnd;return void 0!==t&&(t.applyMatrix4(e),r.applyMatrix4(e),t.needsUpdate=!0),null!==this.boundingBox&&this.computeBoundingBox(),null!==this.boundingSphere&&this.computeBoundingSphere(),this}setPositions(e){let t;e instanceof Float32Array?t=e:Array.isArray(e)&&(t=new Float32Array(e));let r=new i.LuO(t,6,1);return this.setAttribute("instanceStart",new i.eHs(r,3,0)),this.setAttribute("instanceEnd",new i.eHs(r,3,3)),this.instanceCount=this.attributes.instanceStart.count,this.computeBoundingBox(),this.computeBoundingSphere(),this}setColors(e){let t;e instanceof Float32Array?t=e:Array.isArray(e)&&(t=new Float32Array(e));let r=new i.LuO(t,6,1);return this.setAttribute("instanceColorStart",new i.eHs(r,3,0)),this.setAttribute("instanceColorEnd",new i.eHs(r,3,3)),this}fromWireframeGeometry(e){return this.setPositions(e.attributes.position.array),this}fromEdgesGeometry(e){return this.setPositions(e.attributes.position.array),this}fromMesh(e){return this.fromWireframeGeometry(new i.XJ7(e.geometry)),this}fromLineSegments(e){let t=e.geometry;return this.setPositions(t.attributes.position.array),this}computeBoundingBox(){null===this.boundingBox&&(this.boundingBox=new i.NRn);let e=this.attributes.instanceStart,t=this.attributes.instanceEnd;void 0!==e&&void 0!==t&&(this.boundingBox.setFromBufferAttribute(e),n.setFromBufferAttribute(t),this.boundingBox.union(n))}computeBoundingSphere(){null===this.boundingSphere&&(this.boundingSphere=new i.iyt),null===this.boundingBox&&this.computeBoundingBox();let e=this.attributes.instanceStart,t=this.attributes.instanceEnd;if(void 0!==e&&void 0!==t){let r=this.boundingSphere.center;this.boundingBox.getCenter(r);let i=0;for(let n=0,l=e.count;n<l;n++)a.fromBufferAttribute(e,n),i=Math.max(i,r.distanceToSquared(a)),a.fromBufferAttribute(t,n),i=Math.max(i,r.distanceToSquared(a));this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&console.error("THREE.LineSegmentsGeometry.computeBoundingSphere(): Computed radius is NaN. The instanced position data is likely to have NaN values.",this)}}toJSON(){}}},56949:(e,t,r)=>{let i,n;r.d(t,{b:()=>E});var a=r(71646),l=r(42389),o=r(39486);let s=new a.IUQ,f=new a.Pq0,u=new a.Pq0,h=new a.IUQ,c=new a.IUQ,d=new a.IUQ,p=new a.Pq0,m=new a.kn4,y=new a.cZY,v=new a.Pq0,g=new a.NRn,w=new a.iyt,b=new a.IUQ;function x(e,t,r){return b.set(0,0,-t,1).applyMatrix4(e.projectionMatrix),b.multiplyScalar(1/b.w),b.x=n/r.width,b.y=n/r.height,b.applyMatrix4(e.projectionMatrixInverse),b.multiplyScalar(1/b.w),Math.abs(Math.max(b.x,b.y))}class E extends a.eaF{constructor(e=new l.n,t=new o.G({color:0xffffff*Math.random()})){super(e,t),this.isLineSegments2=!0,this.type="LineSegments2"}computeLineDistances(){let e=this.geometry,t=e.attributes.instanceStart,r=e.attributes.instanceEnd,i=new Float32Array(2*t.count);for(let e=0,n=0,a=t.count;e<a;e++,n+=2)f.fromBufferAttribute(t,e),u.fromBufferAttribute(r,e),i[n]=0===n?0:i[n-1],i[n+1]=i[n]+f.distanceTo(u);let n=new a.LuO(i,2,1);return e.setAttribute("instanceDistanceStart",new a.eHs(n,1,0)),e.setAttribute("instanceDistanceEnd",new a.eHs(n,1,1)),this}raycast(e,t){let r,l,o=this.material.worldUnits,s=e.camera;if(null!==s||o||console.error('LineSegments2: "Raycaster.camera" needs to be set in order to raycast against LineSegments2 while worldUnits is set to false.'),!1===o&&(0===this.material.resolution.x||0===this.material.resolution.y))return;let f=void 0!==e.params.Line2&&e.params.Line2.threshold||0;i=e.ray;let u=this.matrixWorld,b=this.geometry,E=this.material;if(n=E.linewidth+f,null===b.boundingSphere&&b.computeBoundingSphere(),w.copy(b.boundingSphere).applyMatrix4(u),o)r=.5*n;else{let e=Math.max(s.near,w.distanceToPoint(i.origin));r=x(s,e,E.resolution)}if(w.radius+=r,!1!==i.intersectsSphere(w)){if(null===b.boundingBox&&b.computeBoundingBox(),g.copy(b.boundingBox).applyMatrix4(u),o)l=.5*n;else{let e=Math.max(s.near,g.distanceToPoint(i.origin));l=x(s,e,E.resolution)}g.expandByScalar(l),!1!==i.intersectsBox(g)&&(o?function(e,t){let r=e.matrixWorld,l=e.geometry,o=l.attributes.instanceStart,s=l.attributes.instanceEnd,f=Math.min(l.instanceCount,o.count);for(let l=0;l<f;l++){y.start.fromBufferAttribute(o,l),y.end.fromBufferAttribute(s,l),y.applyMatrix4(r);let f=new a.Pq0,u=new a.Pq0;i.distanceSqToSegment(y.start,y.end,u,f),u.distanceTo(f)<.5*n&&t.push({point:u,pointOnLine:f,distance:i.origin.distanceTo(u),object:e,face:null,faceIndex:l,uv:null,uv1:null})}}(this,t):function(e,t,r){let l=t.projectionMatrix,o=e.material.resolution,s=e.matrixWorld,f=e.geometry,u=f.attributes.instanceStart,g=f.attributes.instanceEnd,w=Math.min(f.instanceCount,u.count),b=-t.near;i.at(1,d),d.w=1,d.applyMatrix4(t.matrixWorldInverse),d.applyMatrix4(l),d.multiplyScalar(1/d.w),d.x*=o.x/2,d.y*=o.y/2,d.z=0,p.copy(d),m.multiplyMatrices(t.matrixWorldInverse,s);for(let t=0;t<w;t++){if(h.fromBufferAttribute(u,t),c.fromBufferAttribute(g,t),h.w=1,c.w=1,h.applyMatrix4(m),c.applyMatrix4(m),h.z>b&&c.z>b)continue;if(h.z>b){let e=h.z-c.z,t=(h.z-b)/e;h.lerp(c,t)}else if(c.z>b){let e=c.z-h.z,t=(c.z-b)/e;c.lerp(h,t)}h.applyMatrix4(l),c.applyMatrix4(l),h.multiplyScalar(1/h.w),c.multiplyScalar(1/c.w),h.x*=o.x/2,h.y*=o.y/2,c.x*=o.x/2,c.y*=o.y/2,y.start.copy(h),y.start.z=0,y.end.copy(c),y.end.z=0;let f=y.closestPointToPointParameter(p,!0);y.at(f,v);let d=a.cj9.lerp(h.z,c.z,f),w=d>=-1&&d<=1,x=p.distanceTo(v)<.5*n;if(w&&x){y.start.fromBufferAttribute(u,t),y.end.fromBufferAttribute(g,t),y.start.applyMatrix4(s),y.end.applyMatrix4(s);let n=new a.Pq0,l=new a.Pq0;i.distanceSqToSegment(y.start,y.end,l,n),r.push({point:l,pointOnLine:n,distance:i.origin.distanceTo(l),object:e,face:null,faceIndex:t,uv:null,uv1:null})}}}(this,s,t))}}onBeforeRender(e){let t=this.material.uniforms;t&&t.resolution&&(e.getViewport(s),this.material.uniforms.resolution.value.set(s.z,s.w))}}},78230:(e,t,r)=>{r.d(t,{g:()=>a});var i=r(63317),n=r(31653);class a{static init(){n.l.init();let{LTC_FLOAT_1:e,LTC_FLOAT_2:t,LTC_HALF_1:r,LTC_HALF_2:a}=n.l;i.UniformsLib.LTC_FLOAT_1=e,i.UniformsLib.LTC_FLOAT_2=t,i.UniformsLib.LTC_HALF_1=r,i.UniformsLib.LTC_HALF_2=a}}},94858:(e,t,r)=>{r.d(t,{pP:()=>n});var i=r(71646);function n(e,t=!1){let r=null!==e[0].index,l=new Set(Object.keys(e[0].attributes)),o=new Set(Object.keys(e[0].morphAttributes)),s={},f={},u=e[0].morphTargetsRelative,h=new i.LoY;h.morphTargetsRelative=u;let c=0;for(let i=0;i<e.length;++i){let n=e[i],a=0,d=0;if(r!==(null!==n.index))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(let e in n.attributes){if(!l.has(e))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+'. All geometries must have compatible attributes; make sure "'+e+'" attribute exists among all geometries, or in none of them.'),null;void 0===s[e]&&(s[e]=[]),s[e].push(n.attributes[e]),a++}if(a!==l.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+". Make sure all geometries have the same number of attributes."),null;if(u!==n.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(let t in n.morphAttributes){if(!o.has(t))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+".  .morphAttributes must be consistent throughout all geometries."),null;if(n.morphAttributes[t].length!==e[0].morphAttributes[t].length)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+'. All geometries must have the same number of morph targets for the "'+t+'" morph attribute.'),null;void 0===f[t]&&(f[t]=[]),f[t].push(n.morphAttributes[t]),d++}if(d!==o.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+". Make sure all geometries have the same number of morph attributes."),null;if(t){let e;if(r)e=n.index.count;else{if(void 0===n.attributes.position)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+i+". The geometry must have either an index or a position attribute"),null;e=n.attributes.position.count}h.addGroup(c,e,i),c+=e}}if(r){let t=0,r=[];for(let i=0;i<e.length;++i){let n=e[i].index;for(let e=0;e<n.count;++e)r.push(n.getX(e)+t);t+=e[i].attributes.position.count}h.setIndex(r)}for(let e in s){let t=a(s[e]);if(!t)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+e+" attribute."),null;h.setAttribute(e,t)}for(let e in f){let t=f[e][0].length;if(0!==t){h.morphAttributes=h.morphAttributes||{},h.morphAttributes[e]=[];for(let r=0;r<t;++r){let t=[];for(let i=0;i<f[e].length;++i)t.push(f[e][i][r]);let i=a(t);if(!i)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+e+" morphAttribute."),null;h.morphAttributes[e].push(i)}}}return h}function a(e){let t,r,n,a=-1,l=0;for(let i=0;i<e.length;++i){let o=e[i];if(void 0===t&&(t=o.array.constructor),t!==o.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(void 0===r&&(r=o.itemSize),r!==o.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(void 0===n&&(n=o.normalized),n!==o.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(-1===a&&(a=o.gpuType),a!==o.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;l+=o.count*r}let o=new t(l),s=new i.THS(o,r,n),f=0;for(let t=0;t<e.length;++t){let i=e[t];if(i.isInterleavedBufferAttribute){let e=f/r;for(let t=0,n=i.count;t<n;t++)for(let n=0;n<r;n++){let r=i.getComponent(t,n);s.setComponent(t+e,n,r)}}else o.set(i.array,f);f+=i.count*r}return void 0!==a&&(s.gpuType=a),s}}}]);