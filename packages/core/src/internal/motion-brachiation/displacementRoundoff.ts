/**
 * Bound binary64 roundoff in two authored coordinates and their difference.
 *
 * Goldberg 1991, "Relative Error and Ulps": for round-to-nearest the
 * unit roundoff is EPSILON / 2. EPSILON bounds each error using its rounded
 * magnitude and leaves room for rounding in the bound and comparison.
 */
export function displacementRoundoff(
  from: number,
  to: number,
  delta: number,
): number {
  return (
    Number.EPSILON * Math.abs(from) +
    Number.EPSILON * Math.abs(to) +
    Number.EPSILON * Math.abs(delta)
  );
}
