/** The shares of the limits at one time, each with the name of its limit. */
interface IShares {
  readonly time: number;
  readonly names: readonly string[];
  readonly shares: Float64Array;
}

/**
 * The most that any limit takes between two times.
 *
 * A curve rises above the higher of two of its points by at most an eighth of
 * the squared time between them times its curvature. The curvature is the larger
 * of the two that the neighbouring points show, and unknown, hence unbounded,
 * where neither of them has the limit.
 *
 * A limit that only one of the two times has begins or ends there. It is read on
 * its own side of that event, so nothing of it lies between them.
 *
 * @param span The two times and the one before and after them, null where the
 *   motion begins, ends or breaks.
 */
export function peakShare([before, from, to, after]: readonly [IShares | null, IShares, IShares, IShares | null]): number {
  const near: readonly IShares[] = [before, after].flatMap((item) => item ? [item] : []);
  const span: number = to.time - from.time;
  let most: number = 0;
  for (const [i, name] of from.names.entries()) {
    const b: number | undefined = shareOf(to, name, i);
    if (b === undefined) continue;
    const a: number = from.shares[i]!;
    let bend: number = -Infinity;
    for (const item of near) {
      const beside: number | undefined = shareOf(item, name, i);
      if (beside === undefined) continue;
      // Half of the curvature, by Newton's second divided difference.
      const past: number = (beside - b) / (item.time - to.time);
      bend = Math.max(bend, 0, ((b - a) / span - past) / (item.time - from.time));
    }
    if (bend === -Infinity) return Infinity;
    most = Math.max(most, Math.max(a, b) + bend * span * span / 4);
  }
  return most;
}

/** The share of a limit, which mostly stands at the same place at two times. */
function shareOf({ names, shares }: IShares, name: string, at: number): number | undefined {
  return shares[names[at] === name ? at : names.indexOf(name)];
}
