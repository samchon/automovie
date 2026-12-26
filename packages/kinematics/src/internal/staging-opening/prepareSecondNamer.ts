import type { ITimed } from "../leg-solving/ITimed";
import { momentKeys } from "./momentKeys";

/**
 * Prepare a reusable second namer for one immutable `(staging, schedule)` pair.
 *
 * Builds `momentKeys`, exact-time first-moment lookup, and strictly ascending unique
 * moment times once so repeated queries run in O(1) on exact moments and O(log M) on
 * interior seconds with zero module-level caches and bit-identical tie order to `nameSecond`.
 *
 * @param keys Optional precomputed `momentKeys(staging)` array.
 */
export function prepareSecondNamer(
  { staging, schedule: { seconds } }: Pick<ITimed, "staging" | "schedule">,
  keys: readonly string[] = momentKeys(staging),
): (second: number) => string {
  // Map exact finite moment seconds to the FIRST moment's key (smallest moment index wins ties).
  const exact: Map<number, string> = new Map();
  const distinct: { readonly at: number; readonly key: string }[] = [];
  for (let moment: number = 0; moment < keys.length; ++moment) {
    const at: number = seconds[moment]!;
    if (at >= -Infinity && at <= Infinity) {
      if (!exact.has(at)) {
        const key: string = keys[moment]!;
        exact.set(at, key);
        distinct.push({ at, key });
      }
    }
  }
  distinct.sort((a, b) => a.at - b.at);
  const count: number = distinct.length;
  const sortedTimes: Float64Array = new Float64Array(count);
  const sortedKeys: string[] = new Array<string>(count);
  for (let i: number = 0; i < count; ++i) {
    sortedTimes[i] = distinct[i]!.at;
    sortedKeys[i] = distinct[i]!.key;
  }

  return (second: number): string => {
    const hit: string | undefined = exact.get(second);
    if (hit !== undefined) return hit;
    if (count === 0) return "[null,null]";
    if (second >= -Infinity && second <= Infinity) {
      // Binary search for the first index `low` with `sortedTimes[low] > second`.
      let low: number = 0;
      let high: number = count;
      while (low < high) {
        const mid: number = (low + high) >>> 1;
        if (sortedTimes[mid]! < second) low = mid + 1;
        else high = mid;
      }
      const beforeIdx: number = low - 1;
      const afterIdx: number = low;
      if (beforeIdx < 0 || afterIdx >= count)
        return JSON.stringify([
          beforeIdx >= 0 ? sortedKeys[beforeIdx] : null,
          afterIdx < count ? sortedKeys[afterIdx] : null,
        ]);
      const share: number =
        (second - sortedTimes[beforeIdx]!) /
        (sortedTimes[afterIdx]! - sortedTimes[beforeIdx]!);
      return JSON.stringify([
        sortedKeys[beforeIdx],
        sortedKeys[afterIdx],
        Number(share.toPrecision(6)),
      ]);
    }
    return "[null,null]";
  };
}
