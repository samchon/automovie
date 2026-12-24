/**
 * How many equal cubics with exact values and rates at their ends stay within a tolerance.
 *
 * Such a cubic misses its curve by at most `h⁴ / 384` times the greatest fourth derivative, for
 * a piece of `h` seconds.
 *
 * @param fourth Greatest size of the fourth derivative over the seconds.
 */
export function countPieces(
  seconds: number,
  fourth: number,
  tolerance: number,
): number {
  return Math.max(
    1,
    Math.ceil(seconds / Math.sqrt(Math.sqrt((384 * tolerance) / fourth))),
  );
}
