/**
 * Find the knot at or before a place and the share of the way to the next one.
 *
 * @param knots At least one, in increasing order. Places beyond either end read that end.
 */
export function readKnotShare(
  knots: ArrayLike<number>,
  at: number,
): readonly [knot: number, share: number] {
  const last: number = knots.length - 1;
  if (at <= knots[0]!) return [0, 0];
  if (at >= knots[last]!) return [last, 0];
  let low: number = 0;
  let high: number = last;
  while (high - low > 1) {
    const mid: number = (low + high) >> 1;
    if (knots[mid]! <= at) low = mid;
    else high = mid;
  }
  return [low, (at - knots[low]!) / (knots[low + 1]! - knots[low]!)];
}
