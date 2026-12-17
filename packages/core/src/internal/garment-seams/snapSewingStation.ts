/**
 * A normalized arc distance and a polyline vertex can differ by summation
 * roundoff. Preserve the authored vertex on a tie. Each chord contributes
 * one length and one addition before the final normalization.
 */
export function snapSewingStation(
  fractions: readonly number[],
  at: number,
): number {
  let lo: number = 0;
  let hi: number = fractions.length - 1;
  while (hi - lo > 1) {
    const mid: number = Math.floor((lo + hi) / 2);
    if (fractions[mid]! < at) lo = mid;
    else hi = mid;
  }
  const left: number = fractions[lo]!;
  const right: number = fractions[hi]!;
  const nearest: number = at - left < right - at ? left : right;
  return Math.abs(at - nearest) <= 4 * fractions.length * Number.EPSILON
    ? nearest
    : at;
}
