/** The shares of the limits at one time. */
interface IShares {
  readonly time: number;
  readonly shares: Float64Array;
}

/**
 * The most that any limit takes between two times.
 *
 * A curve rises above the higher of two of its points by at most an eighth of
 * the squared time between them times its curvature. The curvature is the larger
 * of the two that the neighbouring points show, and unknown, hence unbounded,
 * without a neighbour or where the limits themselves change.
 *
 * @param span The two times and the one before and after them, null where the
 *   motion begins, ends or breaks.
 */
export function peakShare([before, from, to, after]: readonly [IShares | null, IShares, IShares, IShares | null]): number {
  const near: IShares[] = [before, after].flatMap((item) => item && item.shares.length === from.shares.length ? [item] : []);
  if (!near.length || from.shares.length !== to.shares.length) return Infinity;
  const span: number = to.time - from.time;
  let most: number = 0;
  for (let i: number = 0; i < from.shares.length; ++i) {
    const a: number = from.shares[i]!, b: number = to.shares[i]!;
    let bend: number = 0;
    for (const { time, shares } of near) {
      // Half of the curvature, by Newton's second divided difference.
      const past: number = (shares[i]! - b) / (time - to.time);
      bend = Math.max(bend, ((b - a) / span - past) / (time - from.time));
    }
    most = Math.max(most, Math.max(a, b) + bend * span * span / 4);
  }
  return most;
}
