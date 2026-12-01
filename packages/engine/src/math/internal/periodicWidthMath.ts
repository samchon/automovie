/*
 * The width of a knot sequence's segment, the wrap segment's taken across the
 * period.
 */
export function periodicWidthMath(
  xs: ArrayLike<number>,
  n: number,
  period: number,
  k: number,
): number {
  return k < n - 1 ? xs[k + 1]! - xs[k]! : xs[0]! + period - xs[n - 1]!;
}
