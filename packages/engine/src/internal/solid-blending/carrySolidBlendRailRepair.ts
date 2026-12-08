import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { AutoMovieEngineSolidVector as Vector } from "../../geometry/AutoMovieEngineSolidVector";
import type { ICarrySolidBlendRailChart } from "./ICarrySolidBlendRailChart";
import type { ICarrySolidBlendRailRibbon } from "./ICarrySolidBlendRailRibbon";
import { carrySolidBlendRailRibbon } from "./carrySolidBlendRailRibbon";
import { carrySolidBlendRailSquare } from "./carrySolidBlendRailSquare";
import { carrySolidBlendRailWeight } from "./carrySolidBlendRailWeight";

/**
 * A reversed transverse jet cannot be patched locally into the old strip.
 * Blend shorter co-normal continuations from both rails across the full
 * span.
 */
export function carrySolidBlendRailRepair(
  strip: IAutoMovieSolidSurface,
  span: number,
  parent: IAutoMovieSolidSurface,
  part: IAutoMovieSolidSurface,
  from: ICarrySolidBlendRailChart,
  to: ICarrySolidBlendRailChart,
  widths: readonly number[],
  startSign: number,
  endSign: number,
): IAutoMovieSolidSurface | null {
  const across = carrySolidBlendRailSquare(parent, from, widths, startSign);
  const beyond = carrySolidBlendRailSquare(part, to, widths, endSign);
  if (across === null || beyond === null) return null;
  // Hestenes' cross parameter reaches 0.4 at the other side of the strip.
  const left: ICarrySolidBlendRailRibbon | null = carrySolidBlendRailRibbon(
    parent,
    from,
    across,
    0.4,
  );
  const right: ICarrySolidBlendRailRibbon | null = carrySolidBlendRailRibbon(
    part,
    to,
    beyond,
    0.4,
  );
  if (left === null || right === null) return null;
  const jet = (u: number, c: number): IAutoMovieSolidSurface.IJet => {
    const s: number = u / span;
    if (s < 0 || s > 1) return strip.jet(u, c);
    const a = left(s, c);
    const b = right(1 - s, c);
    const [w, d1, d2] = carrySolidBlendRailWeight(s);
    const d: number = d1 / span;
    const dd: number = d2 / (span * span);
    const dx = Vector.sub(b.p, a.p);
    return {
      p: Vector.combine([
        [1 - w, a.p],
        [w, b.p],
      ]),
      u: Vector.combine([
        [(1 - w) / span, a.s],
        [-w / span, b.s],
        [d, dx],
      ]),
      v: Vector.combine([
        [1 - w, a.v],
        [w, b.v],
      ]),
      uu: Vector.combine([
        [(1 - w) / (span * span), a.ss],
        [w / (span * span), b.ss],
        [(-2 * d) / span, Vector.add(a.s, b.s)],
        [dd, dx],
      ]),
      uv: Vector.combine([
        [(1 - w) / span, a.sv],
        [-w / span, b.sv],
        [d, Vector.sub(b.v, a.v)],
      ]),
      vv: Vector.combine([
        [1 - w, a.vv],
        [w, b.vv],
      ]),
    };
  };
  return { ...strip, jet, point: (u, v) => jet(u, v).p };
}
