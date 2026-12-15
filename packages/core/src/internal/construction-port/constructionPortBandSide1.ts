import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { solidSurfaceJet1 } from "../solid-join/solidSurfaceJet1";
import type { IConstructionPortBandCurve2 } from "./IConstructionPortBandCurve2";
import type { IConstructionPortBandJet1 } from "./IConstructionPortBandJet1";

/**
 * Read a side `sum kappa F(x(c) + lambda t m(c))` with its first-order `(t, c)`
 * jet `(p, s, v)` using `solidSurfaceJet1` when available, matching
 * `constructionPortBandSide` bitwise on `(p, s, v)` without second partials.
 *
 * When `cachedZero` is supplied for a node with `lambda === 0`, reuses that
 * already-evaluated `D1` surface jet at `x.p` instead of re-reading the surface.
 */
export function constructionPortBandSide1(
  surface: IAutoMovieSolidSurface,
  x: IConstructionPortBandCurve2,
  m: IConstructionPortBandCurve2,
  t: number,
  nodes: readonly (readonly [number, number])[],
  cachedZero?: ISolidSurfaceJet1,
  reuseEdge: boolean = true,
): IAutoMovieResult<IConstructionPortBandJet1, IAutoMovieGeometryError, null> {
  const read1:
    | ((
        u: number,
        v: number,
      ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
    | undefined = solidSurfaceJet1.get(surface);
  let px: number = 0;
  let py: number = 0;
  let pz: number = 0;
  let sx: number = 0;
  let sy: number = 0;
  let sz: number = 0;
  let vx: number = 0;
  let vy: number = 0;
  let vz: number = 0;
  let warnings: IAutoMovieGeometryError[] | undefined;
  for (let i: number = 0; i < nodes.length; ++i) {
    const node: readonly [number, number] = nodes[i]!;
    const lambda: number = node[0];
    const kappa: number = node[1];
    const qtu: number = lambda * m.p[0];
    const qtv: number = lambda * m.p[1];
    const qcu: number = x.d1[0] + lambda * t * m.d1[0];
    const qcv: number = x.d1[1] + lambda * t * m.d1[1];
    let j: ISolidSurfaceJet1;
    // At the rail the reflected positions coincide. Keep the original
    // derivative weights and summation order, including signed zero inputs.
    if (cachedZero !== undefined && (lambda === 0 || (
      reuseEdge && t === 0 &&
      Object.is(x.p[0] + lambda * t * m.p[0], x.p[0]) &&
      Object.is(x.p[1] + lambda * t * m.p[1], x.p[1])
    ))) {
      j = cachedZero;
    } else {
      const su: number = x.p[0] + lambda * t * m.p[0];
      const sv: number = x.p[1] + lambda * t * m.p[1];
      const sample: IAutoMovieResult<
        ISolidSurfaceJet1,
        IAutoMovieGeometryError,
        null
      > = read1 !== undefined ? read1(su, sv) : surface.jet(su, sv);
      if (!sample.success)
        return warnings === undefined
          ? sample
          : { ...sample, warnings: [...warnings, ...(sample.warnings ?? [])] };
      if (sample.warnings !== undefined && sample.warnings.length !== 0) {
        if (warnings === undefined) warnings = [...sample.warnings];
        else warnings.push(...sample.warnings);
      }
      j = sample.value;
      if (t === 0 && lambda === 0 && warnings === undefined &&
          Object.is(su, x.p[0]) && Object.is(sv, x.p[1]))
        cachedZero = j;
    }
    const jp: AutoMovieVector3Tuple = j.p;
    const ju: AutoMovieVector3Tuple = j.u;
    const jv: AutoMovieVector3Tuple = j.v;
    px += jp[0] * kappa;
    py += jp[1] * kappa;
    pz += jp[2] * kappa;
    sx += (qtu * ju[0] + qtv * jv[0]) * kappa;
    sy += (qtu * ju[1] + qtv * jv[1]) * kappa;
    sz += (qtu * ju[2] + qtv * jv[2]) * kappa;
    vx += (qcu * ju[0] + qcv * jv[0]) * kappa;
    vy += (qcu * ju[1] + qcv * jv[1]) * kappa;
    vz += (qcu * ju[2] + qcv * jv[2]) * kappa;
  }
  const value: IConstructionPortBandJet1 = {
    p: [px, py, pz],
    s: [sx, sy, sz],
    v: [vx, vy, vz],
  };
  return warnings === undefined
    ? { success: true, value }
    : { success: true, value, warnings };
}
