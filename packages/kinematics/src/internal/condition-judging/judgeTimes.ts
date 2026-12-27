import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import { holdsAt } from "../staged-motion/holdsAt";
import type { IJudgedLeaf } from "./IJudgedLeaf";
import type { ILeafPart } from "./ILeafPart";

/**
 * Prepare something that is there in known seconds and at no other ones.
 *
 * @param times Half-open intervals in any order.
 * @param holds False when it shall not be there.
 */
export function judgeTimes(
  times: readonly IAutoMovieMotionInterval[],
  holds: boolean,
  side: AutoMovieCompilerSide,
): IJudgedLeaf {
  const enclose = (start: number, end: number): ILeafPart => {
    // An instant is there at its own second and in no time around it.
    const isThere: boolean = times.some((one) =>
      start < end
        ? one.start <= start && start < one.end
        : holdsAt(one, start, side),
    );
    const miss: number = isThere === holds ? 0 : Infinity;
    return {
      interval: { start, end },
      miss: { least: miss, most: miss, first: miss, last: miss },
      reached: miss,
      by: "proof",
      missing: null,
      value: null,
    };
  };
  return {
    measure: null,
    unit: "s",
    tolerance: 1,
    cost: 0,
    follows: false,
    enclose,
    ask: ({ start, end }) => {
      if (start === end) return [enclose(start, end)];
      const inside: readonly number[] = times.flatMap((one) => [one.start, one.end]).filter(
        (one) => one > start && one < end,
      );
      const borders: readonly number[] = [
        start,
        ...[...new Set(inside)].sort((a, b) => a - b),
        end,
      ];
      return borders.slice(1).map((to, index) => enclose(borders[index]!, to));
    },
  };
}
