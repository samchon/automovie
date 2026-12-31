import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeFloorCushion } from "../../../templates/furniture/AutoMovieArchetypeFloorCushion";
import type { M } from "./M";
import { assemble } from "./assemble";
import { box } from "./box";
import { facing } from "./facing";
import { grip } from "./grip";
import { ledge } from "./ledge";
import { pad } from "./pad";
import { rod } from "./rod";
import { share } from "./share";
import { tube } from "./tube";

interface Params {
  readonly kind?: "zabuton" | "pouf" | "beanBag";
  readonly width?: M;
  readonly length?: M;
  readonly thickness?: M;
  readonly diameter?: M;
  readonly height?: M;
  readonly edgeRadius?: M;
  readonly handleSpan?: M;
  readonly handleReach?: M;
  readonly handleThickness?: M;
  readonly bolsterHeight?: M;
  readonly bolsterDepth?: M;
  readonly sink?: M;
  readonly mass?: number;
  readonly squeeze?: unknown;
  readonly build?: Readonly<Record<string, unknown>>;
}

export function declareFloorCushionPart(params: AutoMovieArchetypeFloorCushion.IPartParams = {}): IAutoMoviePartAssembly {
  const p = params as Params;
  const kind = p.kind ?? "zabuton";
  if (kind === "zabuton") {
    const width: M = p.width ?? 0.55;
    const length: M = p.length ?? 0.59;
    const thickness: M = p.thickness ?? 0.08;
    const middle = mul(0.5, thickness);
    return assemble({
      members: {
        body: {
          solids: {
            cushion: { ...box("polyester", [width, thickness, length], [0, middle, 0], { weight: share(1) }), ...(p.squeeze === undefined ? {} : { yields: p.squeeze as never }) },
          },
          sites: {
            seat: pad([mul(0.5, width), mul(0.5, length)], [0, thickness, mul(0.25, length)], undefined, {}, "seat"),
            edgeGrip: ledge(mul(0.5, length), thickness, [mul(0.46, width), middle, 0], facing("+x", "+z")),
          },
        },
      },
      totalKg: p.mass ?? 1,
    });
  }
  if (kind === "pouf") {
    const diameter: M = p.diameter ?? 0.55;
    const height: M = p.height ?? 0.35;
    const edgeRadius: M = p.edgeRadius ?? 0.1;
    const radius = mul(0.5, diameter);
    const flat = sub(radius, edgeRadius);
    const thick = mul(0.5, p.handleThickness ?? 0.02);
    const out = sub(add(radius, p.handleReach ?? 0.06), thick);
    const span = p.handleSpan ?? 0.2;
    const y = mul(0.5, height);
    const half = mul(0.5, mul(0.6, span));
    return assemble({
      members: {
        body: {
          solids: {
            cushion: tube("polyurethaneFoam", [radius, 0], height, [0, 0, 0], {
              weight: share(20),
              ...(p.squeeze === undefined ? {} : { yields: p.squeeze as never }),
            }),
            handle: rod("polyester", [thick, 0], [out, y, neg(half)], [out, y, half], { weight: share(0.05) }),
            handleFore: rod("polyester", [thick, 0], [mul(0.9, radius), y, mul(0.5, span)], [out, y, half], { weight: share(0.05) }),
            handleRear: rod("polyester", [thick, 0], [mul(0.9, radius), y, neg(mul(0.5, span))], [out, y, neg(half)], { weight: share(0.05) }),
          },
          sites: {
            seat: pad([mul(2, flat), mul(2, flat)], [0, height, flat], undefined, {}, "seat"),
            edgeGrip: grip(mul(2, half), thick, [out, y, 0], facing("+x", "+z")),
          },
        },
      },
      totalKg: p.mass ?? 5,
    });
  }
  const diameter: M = p.diameter ?? 0.9;
  const height: M = p.height ?? 0.3;
  const radius = mul(0.5, diameter);
  const roll = mul(0.5, p.bolsterDepth ?? 0.3);
  const brim = mul(0.64, radius);
  const seamY = mul(0.42, height);
  const thick = mul(0.5, p.handleThickness ?? 0.02);
  const out = sub(add(radius, p.handleReach ?? 0.06), thick);
  const half = mul(0.5, mul(0.6, p.handleSpan ?? 0.2));
  const handle = {
    handle: rod("polyester", [thick, 0], [out, seamY, neg(half)], [out, seamY, half], { weight: share(0.05) }),
    handleFore: rod("polyester", [thick, 0], [mul(0.9, radius), seamY, mul(0.5, p.handleSpan ?? 0.2)], [out, seamY, half], { weight: share(0.05) }),
    handleRear: rod("polyester", [thick, 0], [mul(0.9, radius), seamY, neg(mul(0.5, p.handleSpan ?? 0.2))], [out, seamY, neg(half)], { weight: share(0.05) }),
  };
  const bolster = {
    crown: {
      ...tube("polyester", [radius, 0], height, [0, 0, 0], {
        weight: share(3),
        ...(p.squeeze === undefined ? {} : { yields: p.squeeze as never }),
      }),
    },
    bolster: {
      ...tube("polyester", [roll, 0], mul(2, brim), [neg(brim), add(height, mul(0.5, p.bolsterHeight ?? 0.5)), neg(roll)], {
        turn: facing("+x"),
        weight: share(1),
      }),
    },
  };
  const bolsterSites = {
    seat: pad([mul(2, brim), sub(add(brim, radius), p.bolsterDepth ?? 0.3)], [0, height, brim], undefined, {}, "seat"),
    backBolster: pad([brim, roll], [0, sub(add(height, mul(0.5, p.bolsterHeight ?? 0.5)), roll), neg(roll)], facing("+z")),
  };
  const sink: M | undefined = p.sink;
  return assemble({
    members: sink === undefined
      ? { body: { solids: { belly: tube("polyester", [mul(0.8, radius), 0], height, [0, 0, 0], { weight: share(3) }), ...handle, ...bolster }, sites: { edgeGrip: grip(mul(2, half), thick, [out, seamY, 0], facing("+x", "+z")), ...bolsterSites } } }
      : {
          body: {
            solids: { belly: tube("polyester", [mul(0.8, radius), 0], height, [0, 0, 0], { weight: share(3) }), ...handle },
            sites: { edgeGrip: grip(mul(2, half), thick, [out, seamY, 0], facing("+x", "+z")) },
          },
          bolsterSink: {
            joint: { type: "slide", at: [0, height, 0], turn: facing("-y", "+z"), range: [0, sink] },
            solids: bolster,
            sites: bolsterSites,
          },
        },
    pairs: [],
    totalKg: p.mass ?? 6,
  });
}
function add(a: M, b: M): M { return { operator: "+", left: a, right: b }; }
function sub(a: M, b: M): M { return { operator: "-", left: a, right: b }; }
function mul(a: M, b: M): M { return { operator: "*", left: a, right: b }; }
function neg(a: M): M { return mul(-1, a); }
