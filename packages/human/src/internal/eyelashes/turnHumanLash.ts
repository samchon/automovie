/**
 * Direction of a lash's centreline in its plane, a fraction along the shaft.
 *
 * Curvature falls linearly from the root's `k` to the tip's `ratio k`, so
 * the turn is `k (s - (1 - ratio) s^2 / (2 L))` at arc length `s`. Choosing
 * `k = 2 curl / (L (1 + ratio))` makes the whole turn `curl`; in the fraction
 * `x = s / L` the length cancels.
 *
 * @param lift Direction at the root, radians from the outward axis.
 * @param curl Whole turn from root to tip, radians.
 * @param ratio Tip curvature over root curvature.
 * @param x Fraction of the shaft from the root.
 * @returns Direction at `x`, radians from the outward axis towards the away axis.
 */
export function turnHumanLash(
  lift: number,
  curl: number,
  ratio: number,
  x: number,
): number {
  return lift + (curl * x * (2 - (1 - ratio) * x)) / (1 + ratio);
}
