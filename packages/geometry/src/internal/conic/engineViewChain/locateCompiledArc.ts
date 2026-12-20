/**
 * Locate the arc index owning unwrapped phase `p` using an `O(1)` monotone
 * cursor check (`cursor`, then `cursor + 1`) with exact binary-search fallback.
 *
 * Matches the join convention of `solveChainRay`: a join phase `p === spanStart[j]`
 * returns the arc `j` starting at `p`.
 */
export function locateCompiledArc(
  spanStart: Float64Array,
  count: number,
  p: number,
  cursor: number,
): number {
  if (
    spanStart[cursor]! <= p &&
    (cursor + 1 === count || p < spanStart[cursor + 1]!)
  ) {
    return cursor;
  }
  const next: number = cursor + 1;
  if (
    next < count &&
    spanStart[next]! <= p &&
    (next + 1 === count || p < spanStart[next + 1]!)
  ) {
    return next;
  }
  let lo: number = 0;
  let hi: number = count - 1;
  while (lo < hi) {
    const mid: number = (lo + hi + 1) >> 1;
    if (spanStart[mid]! <= p) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}
