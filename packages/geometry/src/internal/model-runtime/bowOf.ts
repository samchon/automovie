/**
 * The farthest that a value leaves a straight line over a quarter of a way: an eighth of a quarter
 * squared times the change of its rate, or half a quarter times the rate itself.
 */
export function bowOf(rate: number, change: number): number {
  return Math.min(rate / 8, change / 128);
}
