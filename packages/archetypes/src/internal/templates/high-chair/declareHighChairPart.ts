import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHighChair } from "../../../templates/furniture/AutoMovieArchetypeHighChair";
import type { M } from "./M";
import type { Point } from "./Point";
import type { Solid } from "./Solid";
import { assemble } from "./assemble";
import { ball } from "./ball";
import { block } from "./block";
import { facing } from "./facing";
import { pad } from "./pad";
import { rod } from "./rod";
import { share } from "./share";

interface Params {
  readonly width?: M;
  readonly depth?: M;
  readonly height?: M;
  readonly seatHeight?: M;
  readonly seatWidth?: M;
  readonly seatDepth?: M;
  readonly leg?: M;
  readonly shell?: M;
  readonly sideHeight?: M;
  readonly tray?: boolean;
  readonly trayWidth?: M;
  readonly trayDepth?: M;
  readonly trayThickness?: M;
  readonly trayRoom?: M;
  readonly mass?: number;
}
export function declareHighChairPart(params: AutoMovieArchetypeHighChair.IPartParams = {}): IAutoMoviePartAssembly {
  const p = params as Params;
  const width: M = p.width ?? 0.56;
  const depth: M = p.depth ?? 0.59;
  const height: M = p.height ?? 0.9;
  const seatHeight: M = p.seatHeight ?? 0.54;
  const seatWidth: M = p.seatWidth ?? 0.25;
  const seatDepth: M = p.seatDepth ?? 0.22;
  const leg: M = p.leg ?? 0.025;
  const shell: M = p.shell ?? 0.02;
  const sideHeight: M = p.sideHeight ?? 0.18;
  const radius = mul(0.5, leg);
  const x = mul(0.5, seatWidth);
  const z = mul(0.5, seatDepth);
  const under = sub(seatHeight, shell);
  const side = add(seatHeight, sideHeight);
  const feet = corners(sub(mul(0.5, width), radius), sub(mul(0.5, depth), radius), radius);
  const heads = corners(sub(x, radius), sub(z, radius), under);
  const tray = p.tray ?? false;
  const trayRoom: M = p.trayRoom ?? 0.14;
  const trayWidth: M = p.trayWidth ?? 0.5;
  const trayDepth: M = p.trayDepth ?? 0.3;
  const trayThickness: M = p.trayThickness ?? 0.015;
  const lay = sub(trayRoom, z);
  const solids: Record<string, Solid> = {
    foot: ball("steel", radius, [0, 0, 0], { copies: feet, weight: share(0.05) }),
  };
  for (const [key, foot] of Object.entries(feet)) {
    solids[`leg-${key}`] = rod("steel", [radius, 0], foot, (heads as Record<string, Point>)[key]!, { weight: share(0.7) });
  }
  solids.seat = block("polypropylene", [neg(x), under, neg(z)], [x, seatHeight, z], { weight: share(1) });
  solids.back = block("polypropylene", [sub(neg(x), shell), under, sub(neg(z), shell)], [add(x, shell), height, neg(z)], { weight: share(1.4) });
  solids.sideLeft = block("polypropylene", [x, under, neg(z)], [add(x, shell), side, z], { weight: share(0.6) });
  solids.sideRight = block("polypropylene", [sub(neg(x), shell), under, neg(z)], [neg(x), side, z], { weight: share(0.6) });
  if (tray) {
    solids.tray = block("polypropylene", [mul(-0.5, trayWidth), side, lay], [mul(0.5, trayWidth), add(side, trayThickness), add(lay, trayDepth)], { weight: share(1) });
  }
  return assemble({
    members: {
      body: {
        solids,
        sites: {
          seat: pad([seatWidth, seatDepth], [0, seatHeight, z], facing("+y"), {}, "seat"),
          ...(tray ? { top: pad([trayWidth, trayDepth], [0, add(side, trayThickness), add(lay, mul(0.5, trayDepth))], facing("+y"), {}, "top") } : {}),
        },
      },
    },
    totalKg: p.mass ?? (tray ? 3.6 : 7),
  });
}
function corners(x: M, z: M, y: M) {
  return {
    frontLeft: [x, y, z] as const, frontRight: [neg(x), y, z] as const,
    rearLeft: [x, y, neg(z)] as const, rearRight: [neg(x), y, neg(z)] as const,
  };
}
function add(a: M, b: M): M { return { operator: "+", left: a, right: b }; }
function sub(a: M, b: M): M { return { operator: "-", left: a, right: b }; }
function mul(a: M, b: M): M { return { operator: "*", left: a, right: b }; }
function neg(a: M): M { return mul(-1, a); }
