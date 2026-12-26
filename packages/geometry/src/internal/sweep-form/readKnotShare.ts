/**
 * Find the knot at or before a place and the share of the way to the next one.
 *
 * @param knots At least one, in increasing order. Places beyond either end read that end.
 */
export function readKnotShare(
  knots: readonly number[],
  at: number,
): readonly [knot: number, share: number] {
  const last: number = knots.length - 1;
  if (at <= knots[0]!) return [0, 0];
  if (at >= knots[last]!) return [last, 0];
  let k: number = 0;
  while (knots[k + 1]! <= at) ++k;
  return [k, (at - knots[k]!) / (knots[k + 1]! - knots[k]!)];
}
