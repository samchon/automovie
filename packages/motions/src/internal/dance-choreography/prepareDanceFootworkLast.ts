import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionHumanDanceFootKey } from "@automovie/interface";

/**
 * The last key arrived by a second (the first when none has).
 */
export function prepareDanceFootworkLast(
  keys: readonly IAutoMovieMotionHumanDanceFootKey[],
): (t: number) => number {
  const firstAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      keys.length,
      (i: number): number => keys[i]!.time,
    );
  return (t: number): number => Math.max(0, firstAfter(t) - 1);
}
