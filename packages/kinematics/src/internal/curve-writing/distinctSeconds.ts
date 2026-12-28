import { isOneSecond } from "./isOneSecond";

/**
 * Keep one second of each instant, rising.
 *
 * Of several that name one instant the one that is given first stays, so what is stated is given
 * ahead of what a calculation has found.
 */
export function distinctSeconds(
  seconds: Iterable<number>,
  tolerance?: number,
): number[] {
  const kept: number[] = [];
  for (const second of seconds) {
    const last = kept.at(-1);
    if (last === undefined || second >= last) {
      if (last === undefined || !isOneSecond(last, second, tolerance)) kept.push(second);
      continue;
    }
    let low: number = 0;
    let high: number = kept.length;
    while (low < high) {
      const middle: number = Math.floor((low + high) / 2);
      if (kept[middle]! < second) low = middle + 1;
      else high = middle;
    }
    if (
      (low > 0 && isOneSecond(kept[low - 1]!, second, tolerance)) ||
      (low < kept.length && isOneSecond(kept[low]!, second, tolerance))
    ) continue;
    kept.splice(low, 0, second);
  }
  return kept;
}
