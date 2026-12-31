import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { AutoMovieArchetypeLectern } from "../../../templates/furniture/AutoMovieArchetypeLectern";
import type { M } from "./M";
import type { Solid } from "./Solid";
import { assemble } from "./assemble";
import { box } from "./box";
import { edge } from "./edge";
import { pad } from "./pad";
import { share } from "./share";

interface Params {
  readonly width?: M;
  readonly depth?: M;
  readonly height?: M;
  readonly slope?: M;
  readonly slab?: M;
  readonly panel?: M;
  readonly mass?: number;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
const INCH = 0.0254;

export function declareLecternPart(params: AutoMovieArchetypeLectern.IPartParams = {}): IAutoMoviePartAssembly {
  const p = params as Params;
  const width: M = p.width ?? 23 * INCH;
  const depth: M = p.depth ?? 15.75 * INCH;
  const height: M = p.height ?? 46 * INCH;
  const slope: M = p.slope ?? 15;
  const slab: M = p.slab ?? 0.02;
  const panel: M = p.panel ?? 0.018;
  const kg = p.mass ?? 22.5;
  const x = mul(0.5, width);
  const run = mul(depth, AutoMovieArchetypeMeasure.cos(slope));
  const rise = mul(depth, AutoMovieArchetypeMeasure.sin(slope));
  const z = mul(0.5, run);
  const seat = mul(slab, AutoMovieArchetypeMeasure.sin(slope));
  const back = sub(height, seat);
  const front = sub(back, rise);
  const insideLeft = sub(x, panel);
  const right = neg(x);
  const insideRight = add(right, panel);
  const normal: readonly [M, M, M] = [0, AutoMovieArchetypeMeasure.cos(slope), AutoMovieArchetypeMeasure.sin(slope)];
  const along: readonly [M, M, M] = [0, neg(AutoMovieArchetypeMeasure.sin(slope)), AutoMovieArchetypeMeasure.cos(slope)];
  const board = (lo: M, hi: M, from: M, to: M, high: M, low: M, weight: number): Solid => ({
    material: "oak" as const,
    at: [0, 0, 0] as const,
    weight: share(weight),
    color: "#6b4a2f",
    shape: {
      type: "loft" as const,
      outer: [
        [{ x: lo, y: 0, z: from }, { x: hi, y: 0, z: from }, { x: hi, y: high, z: from }, { x: lo, y: high, z: from }],
        [{ x: lo, y: 0, z: to }, { x: hi, y: 0, z: to }, { x: hi, y: low, z: to }, { x: lo, y: low, z: to }],
      ],
    },
  });
  const surfaceTurn = { turns: [{ axis: "x" as const, degrees: slope }] };
  const topAt: readonly [M, M, M] = [0, sub(height, mul(0.5, rise)), mul(slab, AutoMovieArchetypeMeasure.sin(slope))];
  const faceAt: readonly [M, M, M] = [0, sub(height, rise), add(mul(0.5, run), mul(slab, AutoMovieArchetypeMeasure.sin(slope)))];
  const surfaceFrame = { out: normal, along } as const;
  return assemble({
    members: {
      body: {
        solids: {
          sideLeft: board(insideLeft, x, neg(z), z, back, front, 4),
          sideRight: board(right, insideRight, neg(z), z, back, front, 4),
          backBoard: board(insideRight, insideLeft, neg(z), add(neg(z), panel), back, sub(back, mul(panel, AutoMovieArchetypeMeasure.tan(slope))), 6),
          frontBoard: board(insideRight, insideLeft, sub(z, panel), z, add(front, mul(panel, AutoMovieArchetypeMeasure.tan(slope))), front, 5),
          surface: box("oak", [width, slab, depth], [0, sub(height, seat), neg(z)], {
            turn: surfaceTurn,
            weight: share(3.5),
            color: "#7d5a3c",
          }),
        },
        sites: {
          top: pad([width, depth], topAt, surfaceFrame, {}, "top"),
          face: edge(width, faceAt, surfaceFrame),
        },
      },
    },
    totalKg: kg,
    ...(p.drawings === undefined ? {} : { drawings: p.drawings }),
  });
}

function add(a: M, b: M): M { return { operator: "+", left: a, right: b }; }
function sub(a: M, b: M): M { return { operator: "-", left: a, right: b }; }
function mul(a: M, b: M): M { return { operator: "*", left: a, right: b }; }
function neg(a: M): M { return mul(-1, a); }
