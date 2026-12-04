/*
 * Shared binary64 magnitude gate; zero and nonfinite inputs retain the
 * ordinary norm path.
 */
export function extremeScale(largest: number): number {
  return largest > 0 && (largest < 2 ** -511 || largest > 2 ** 511)
    ? largest
    : 0;
}
