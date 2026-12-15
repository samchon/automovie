/**
 * Exact closed-form inversion of the rational quadratic upper-face conic
 * `z(t) = side * (2 w t (1 - t) + t^2) / ((1 - t)^2 + 2 w t (1 - t) + t^2)`
 * returning the vertical drop `drop * t^2 / ((1 - t)^2 + 2 w t (1 - t) + t^2)`
 * at horizontal offset `z` (`Derived`, cancellation-free Citardauq root).
 *
 * Unlike the naive quadratic root formula, the Citardauq form
 * `t = u / (u + w (1 - u) + sqrt((1 - u) (u + w^2 (1 - u))))`
 * has strictly positive denominator for every `w > 0` and `u = z / side in [0, 1]`,
 * remaining smooth across the quadratic-coefficient zero crossing
 * `u = (1 - 2 w) / (2 - 2 w)` and exact at both endpoints `z <= 0` and `z >= side`.
 */
export function humanNailSinkClosedForm(
  side: number,
  drop: number,
  w: number,
  z: number,
): number {
  if (z <= 0) return 0;
  if (z >= side) return drop;
  const u: number = z / side;
  const oneMinusU: number = (side - z) / side;
  const halfB: number = u + w * oneMinusU;
  const disc: number = oneMinusU * (u + w * w * oneMinusU);
  const t: number = u / (halfB + Math.sqrt(disc > 0 ? disc : 0));
  const oneMinusT: number = 1 - t;
  const tSq: number = t * t;
  return (drop * tSq) / (oneMinusT * oneMinusT + 2 * w * t * oneMinusT + tSq);
}
