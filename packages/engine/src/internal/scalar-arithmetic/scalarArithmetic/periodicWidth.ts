/**
 * The width of one segment of a knot sequence, its last segment wrapping to
 * the first knot of the next period.
 *
 * @param xs Strictly increasing knots, at least `n`.
 * @param n Number of knots used.
 * @param period Repeat length.
 * @param k The segment's index, below `n`.
 * @returns The distance from knot `k` to the next knot.
 */
export function periodicWidth(
  xs: ArrayLike<number>,
  n: number,
  period: number,
  k: number,
): number {
  return k < n - 1 ? xs[k + 1]! - xs[k]! : xs[0]! + period - xs[n - 1]!;
}
