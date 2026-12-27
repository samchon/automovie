import type { IMassWant } from "./IMassWant";

/**
 * Attach wishes to the sorted keys within range, in declaration order.
 * A wish between two retained keys may belong to both. Compare differences
 * directly, since adding the tolerance to a time can round across a key.
 */
export function groupMassWants(
  seconds: readonly number[],
  wants: readonly IMassWant[],
  near: number,
  accepts: (want: IMassWant) => boolean,
): readonly (readonly IMassWant[])[] {
  const groups: IMassWant[][] = seconds.map(() => []);
  for (const want of wants) {
    const { second } = want;
    let low: number = 0;
    let high: number = seconds.length;
    while (low < high) {
      const middle: number = (low + high) >>> 1;
      if (second - seconds[middle]! > near) low = middle + 1;
      else high = middle;
    }
    if (
      low === seconds.length ||
      !(Math.abs(second - seconds[low]!) <=
      near) ||
      !accepts(want)
    )
      continue;
    do {
      groups[low++]!.push(want);
    } while (low < seconds.length && Math.abs(second - seconds[low]!) <= near);
  }
  return groups;
}
