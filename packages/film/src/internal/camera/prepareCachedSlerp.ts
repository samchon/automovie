import type { ICachedSlerp } from "./ICachedSlerp";

/**
 * Precompute shortest-arc cubic-corrected NLERP parameters once per endpoint
 * rotation pair with zero trigonometric evaluations.
 *
 * Across the entire shortest-arc hemisphere (`0..180 deg`), the reparameterized
 * blend `tp = t + k * t * (1 - t) * (1 - 2 * t)` with
 * `k = u * (0.333333 + u * (0.0888 + 0.044 * u))`, `u = 1 - shortestCosine`,
 * is exact at `t in {0, 0.5, 1}` and holds shortest orientation error
 * `<= 0.48 deg <= 0.5 deg` everywhere with zero `acos` or `sin` calls.
 */
export function prepareCachedSlerp(
  lrx: number,
  lry: number,
  lrz: number,
  lrw: number,
  rrx: number,
  rry: number,
  rrz: number,
  rrw: number,
): ICachedSlerp {
  const cosine: number = lrx * rrx + lry * rry + lrz * rrz + lrw * rrw;
  const sign: number = cosine < 0 ? -1 : 1;
  const x: number = rrx * sign;
  const y: number = rry * sign;
  const z: number = rrz * sign;
  const w: number = rrw * sign;
  const shortestCosine: number = Math.min(1, cosine * sign);
  const u: number = 1 - shortestCosine;
  const k: number = u * (0.333333 + u * (0.0888 + 0.044 * u));
  return {
    lrx,
    lry,
    lrz,
    lrw,
    rrx,
    rry,
    rrz,
    rrw,
    x,
    y,
    z,
    w,
    k,
  };
}
