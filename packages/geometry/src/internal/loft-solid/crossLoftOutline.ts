/**
 * Find the place half the length of a closed sketch farther round, as an
 * interval between two of its points and the share of it.
 *
 * It falls on a point where every point has its opposite one, and between two
 * points elsewhere. A place on the near side of a point, at the end of its
 * interval, has its opposite on the near side as well.
 *
 * @param lengths Length up to each point and once round.
 */
export function crossLoftOutline(
  lengths: readonly number[], [interval, share]: readonly [interval: number, share: number],
): [interval: number, share: number] {
  const m: number = lengths.length - 1;
  const whole: number = lengths[m]!;
  // Below this two places are one: it is the least width of an interval.
  const same: number = 1e-9 * whole;
  const from: number = lengths[interval]! +
    share * (lengths[interval +
    1]! -
    lengths[interval]!);
  let at: number = from + whole / 2;
  if (at >= whole - same) at = Math.max(0, at - whole);
  // The last point that is reached. The near side of a point belongs to the interval before it.
  let i: number = m - 1;
  while (i > 0 && lengths[i]! > at + same) --i;
  if (Math.abs(at - lengths[i]!) <= same)
    return share === 1 ? [(i + m - 1) % m, 1] : [i, 0];
  return [i, (at - lengths[i]!) / (lengths[i + 1]! - lengths[i]!)];
}
