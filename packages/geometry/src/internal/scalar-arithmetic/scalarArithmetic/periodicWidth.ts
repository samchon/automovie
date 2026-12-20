/**
 * Return the width of knot segment `k`, the last segment wrapping to the next
 * period.
 *
 * Reads the first `n` strictly increasing knots of `xs`.
 */
export function periodicWidth(
  xs: ArrayLike<number>,
  n: number,
  period: number,
  k: number,
): number {
  return k < n - 1 ? xs[k + 1]! - xs[k]! : xs[0]! + period - xs[n - 1]!;
}
