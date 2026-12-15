import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector as Vector } from "../../geometry/solid/AutoMovieCoreSolidVector";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { solidSurfaceJet1 } from "../solid-join/solidSurfaceJet1";
import type { BlendRailRibbonReader } from "./BlendRailRibbonReader";
import type { BlendRailRibbonReader1 } from "./BlendRailRibbonReader1";
import type { ICarrySolidBlendRailChart } from "./ICarrySolidBlendRailChart";
import { carrySolidBlendRailRibbon } from "./carrySolidBlendRailRibbon";
import { carrySolidBlendRailRibbon1 } from "./carrySolidBlendRailRibbon1";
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
): IAutoMovieResult<IAutoMovieSolidSurface | null, IAutoMovieGeometryError, null> {
  const first = carrySolidBlendRailSquare(parent, from, widths, startSign);
  if (!first.success) return first;
  const last = carrySolidBlendRailSquare(part, to, widths, endSign);
  if (!last.success) return last;
  const across = first.value;
  const beyond = last.value;
  if (across === null || beyond === null) return { success: true, value: null };
  // Hestenes' cross parameter reaches 0.4 at the other side of the strip.
  const left: BlendRailRibbonReader | null = carrySolidBlendRailRibbon(
    parent,
    from,
    across,
    0.4,
  );
  const right: BlendRailRibbonReader | null = carrySolidBlendRailRibbon(
    part,
    to,
    beyond,
    0.4,
  );
  const left1: BlendRailRibbonReader1 | null = carrySolidBlendRailRibbon1(
    parent,
    from,
    across,
    0.4,
  );
  const right1: BlendRailRibbonReader1 | null = carrySolidBlendRailRibbon1(
    part,
    to,
    beyond,
    0.4,
  );
  if (left === null || right === null || left1 === null || right1 === null)
    return { success: true, value: null };
  const readStrip1:
    | ((
        u: number,
        v: number,
      ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
    | undefined = solidSurfaceJet1.get(strip);
  const jet1 = (
    u: number,
    c: number,
  ): IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null> => {
    const s: number = u / span;
    if (s < 0 || s > 1)
      return readStrip1 !== undefined ? readStrip1(u, c) : strip.jet(u, c);
    const first: ReturnType<BlendRailRibbonReader1> = left1(s, c);
    if (!first.success) return first;
    const last: ReturnType<BlendRailRibbonReader1> = right1(1 - s, c);
    if (!last.success) return last;
    const a: (typeof first)["value"] = first.value;
    const b: (typeof last)["value"] = last.value;
    const [w, d1]: [number, number, number] = carrySolidBlendRailWeight(s);
    const d: number = d1 / span;
    const dx: ReturnType<typeof Vector.sub> = Vector.sub(b.p, a.p);
    const value: ISolidSurfaceJet1 = {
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
    };
    const wA: readonly IAutoMovieGeometryError[] | undefined = first.warnings;
    const wB: readonly IAutoMovieGeometryError[] | undefined = last.warnings;
    if (wA === undefined && wB === undefined)
      return { success: true, value };
    return {
      success: true,
      value,
      warnings: [...(wA ?? []), ...(wB ?? [])],
    };
  };
  const jet: IAutoMovieSolidSurface["jet"] = (u, c) => {
    const s: number = u / span;
    if (s < 0 || s > 1) return strip.jet(u, c);
    const first = left(s, c);
    if (!first.success) return first;
    const last = right(1 - s, c);
    if (!last.success) return last;
    const a = first.value;
    const b = last.value;
    const [w, d1, d2] = carrySolidBlendRailWeight(s);
    const d: number = d1 / span;
    const dd: number = d2 / (span * span);
    const dx = Vector.sub(b.p, a.p);
    return {
      success: true,
      value: {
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
      },
    };
  };
  const surface: IAutoMovieSolidSurface = {
    ...strip,
    jet,
    point: (u: number, v: number) => {
      const sampled: ReturnType<typeof jet1> = jet1(u, v);
      return sampled.success
        ? {
            success: true,
            value: sampled.value.p,
            ...(sampled.warnings === undefined
              ? {}
              : { warnings: sampled.warnings }),
          }
        : sampled;
    },
  };
  solidSurfaceJet1.set(surface, jet1);
  return {
    success: true,
    value: surface,
  };
}
