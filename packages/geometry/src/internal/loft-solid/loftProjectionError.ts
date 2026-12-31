/**
 * Bound the error of a squared distance before comparing or pruning.
 *
 * Write q = su + tv and r = p - q. For every triangle point w,
 * |p - w|² = |r|² - 2 r·(w - q) + |w - q|². The maximum of
 * r·w is attained at a corner. This bounds the possible improvement
 * over q even when the Gram system is ill-conditioned.
 *
 * With scale = |p|² + |u|² + |v|², Cauchy-Schwarz bounds the absolute
 * term sum of each dot by scale. Allow 16 eps per dot including input
 * differences, 128 eps for the gap and another 128 for the residual,
 * rounded simplex boundary and underflow. A small residual by itself
 * cannot bound the error from subtracting two much larger coordinates.
 *
 * @reference [Jaggi](https://proceedings.mlr.press/v28/jaggi13.pdf) §2, linearization gap over a convex hull
 */
export function loftProjectionError(
  scale: number, uu: number, uv: number, vv: number,
  pu: number, pv: number, s: number, t: number,
): number {
  const a: number = pu - s * uu - t * uv;
  const b: number = pv - s * uv - t * vv;
  const maxAB: number = a > 0 ? (b > a ? b : a) : (b > 0 ? b : 0);
  const gap: number = maxAB - s * a - t * b;
  return 2 * (gap > 0 ? gap : 0) +
    (256 * Number.EPSILON * scale +
    256 * Number.MIN_VALUE);
}
