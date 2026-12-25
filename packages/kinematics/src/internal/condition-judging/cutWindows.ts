import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { IJudgedWindow } from "./IJudgedWindow";
import type { ILeafPart } from "./ILeafPart";

/**
 * Cut an interval at the borders of all parts that are known.
 *
 * @param known The parts of each leaf, in order of time and without an overlap.
 * @param combine Gives the miss of the whole from the part of each leaf.
 */
export function cutWindows(
  known: readonly (readonly ILeafPart[])[],
  interval: IAutoMovieMotionInterval,
  combine: (parts: readonly (ILeafPart | null)[]) => IEnclosed,
): readonly IJudgedWindow[] {
  const { start, end } = interval;
  const inside: readonly number[] = known.flat().flatMap((part) => [part.interval.start, part.interval.end]).filter(
    (one) => one > start && one < end,
  );
  const borders: readonly number[] = [
    start,
    ...[...new Set(inside)].sort((a, b) => a - b),
    end,
  ];
  const at: number[] = known.map(() => 0);
  return borders.slice(1).map((to, index) => {
    const from: number = borders[index]!;
    const parts: readonly (ILeafPart | null)[] = known.map((list, leaf) => {
      let place: number = at[leaf]!;
      while (place < list.length - 1 && list[place]!.interval.end <= from)
        ++place;
      at[leaf] = place;
      const part: ILeafPart | undefined = list[place];
      return part && part.interval.start <= from && part.interval.end >= to
        ? part
        : null;
    });
    return { interval: { start: from, end: to }, parts, miss: combine(parts) };
  });
}
