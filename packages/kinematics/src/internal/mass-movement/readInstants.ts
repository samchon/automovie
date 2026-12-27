import type { AutoMovieCompilerSide } from "@automovie/interface";

/**
 * Tell at which second a curve is read for one side of a second that stands for several.
 *
 * Two calculations of one change find seconds that differ by rounding, and only one of them is kept. What
 * changes there at once has changed only behind the last of them. So the movement before the kept second is
 * read at the first one, and the movement behind it at the last one.
 *
 * @param kept The seconds that are kept, rising.
 * @param all All seconds, in any order. One beside a kept one belongs to the nearest.
 * @param fine Seconds up to which two may stand for one.
 */
export function readInstants(
  kept: readonly number[],
  all: readonly number[],
  fine: number,
): (second: number, side: AutoMovieCompilerSide) => number {
  const ends: Map<number, readonly [first: number, last: number]> = new Map();
  for (const second of all) {
    let [low, high]: [number, number] = [0, kept.length];
    while (low < high) {
      const middle: number = (low + high) >> 1;
      if (kept[middle]! < second) low = middle + 1;
      else high = middle;
    }
    const [before, behind]: readonly [number, number] = [
      kept[low - 1] ?? -Infinity,
      kept[low] ?? Infinity,
    ];
    const own: number = second - before < behind - second ? before : behind;
    if (own === second || Math.abs(own - second) > fine) continue;
    const [first, last] = ends.get(own) ?? [own, own];
    ends.set(own, [Math.min(first, second), Math.max(last, second)]);
  }
  return (second, side) => ends.get(second)?.[side === "left" ? 0 : 1] ??
    second;
}
