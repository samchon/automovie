/**
 * Whole steps at or above `length / pitch`, deciding near-integers by the bounded
 * residual in metres rather than a count-proportional quotient tolerance.
 */
export function wholeAboveSteps(length: number, pitch: number): number {
  const raw: number = length / pitch;
  const lo: number = Math.floor(raw);
  if (lo >= 1) {
    const bound: number = 4 * Number.EPSILON * Math.max(length, lo * pitch);
    if (length - lo * pitch <= bound) return lo;
  }
  return Math.ceil(raw);
}
