import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypeConsole } from "../../../templates/furniture/AutoMovieArchetypeConsole";
import type { M } from "./M";
import { assemble } from "./assemble";
import { block } from "./block";
import { edge } from "./edge";
import { facing } from "./facing";
import { pad } from "./pad";
import { share } from "./share";

interface Params {
  readonly size?: "48in" | "60in" | "72in";
  readonly width?: M;
  readonly height?: M;
  readonly depth?: M;
  readonly reach?: M;
  readonly slab?: M;
  readonly panel?: M;
  readonly sheet?: M;
  readonly mass?: number;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}
const INCH = 0.0254;
const WIDTHS = { "48in": 48 * INCH, "60in": 60 * INCH, "72in": 72 * INCH } as const;

export function declareConsolePart(params: AutoMovieArchetypeConsole.IPartParams = {}): IAutoMoviePartAssembly {
  const p = params as Params;
  const width: M = p.width ?? WIDTHS[p.size ?? "60in"];
  const height: M = p.height ?? 29 * INCH;
  const depth: M = p.depth ?? 34.625 * INCH;
  const reach: M = p.reach ?? 20 * INCH;
  const slab: M = p.slab ?? 1.125 * INCH;
  const panel: M = p.panel ?? 0.03;
  const sheet: M = p.sheet ?? 0.0015;
  const x = mul(0.5, width);
  const bay = sub(depth, reach);
  const under = sub(height, slab);
  return assemble({
    members: {
      body: {
        solids: {
          surface: block("birch", [neg(x), under, bay], [x, height, depth], { weight: share(10), color: "#8a6a4a" }),
          panelLeft: block("birch", [sub(x, panel), 0, bay], [x, under, depth], { weight: share(7), color: "#8a6a4a" }),
          panelRight: block("birch", [neg(x), 0, bay], [add(neg(x), panel), under, depth], { weight: share(7), color: "#8a6a4a" }),
          bayLeft: block("steel", [neg(x), 0, 0], [add(neg(x), sheet), height, bay], { weight: share(1.5), color: "#7f858a" }),
          bayRight: block("steel", [sub(x, sheet), 0, 0], [x, height, bay], { weight: share(1.5), color: "#7f858a" }),
          bayBack: block("steel", [neg(x), 0, 0], [x, height, sheet], { weight: share(1.5), color: "#7f858a" }),
          bayBottom: block("steel", [neg(x), 0, 0], [x, sheet, bay], { weight: share(1.5), color: "#7f858a" }),
          bayRoof: block("steel", [neg(x), sub(height, sheet), 0], [x, height, bay], { weight: share(1.5), color: "#7f858a" }),
        },
        sites: {
          top: pad([width, reach], [0, height, sub(depth, mul(0.5, reach))], facing("+y"), {}, "top"),
          edge: edge(width, [0, height, depth], facing("+y")),
        },
      },
    },
    totalKg: p.mass ?? 85,
    ...(p.drawings === undefined ? {} : { drawings: p.drawings }),
  });
}

function add(a: M, b: M): M { return { operator: "+", left: a, right: b }; }
function sub(a: M, b: M): M { return { operator: "-", left: a, right: b }; }
function mul(a: M, b: M): M { return { operator: "*", left: a, right: b }; }
function neg(a: M): M { return mul(-1, a); }
