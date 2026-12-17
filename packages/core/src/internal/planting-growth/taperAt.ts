/**
 * Radius of a straight cone between its two ends, exact at both: `share` is 0
 * at the start and 1 at the end.
 */
export function taperAt(start: number, end: number, share: number): number {
  return start * (1 - share) + end * share;
}
