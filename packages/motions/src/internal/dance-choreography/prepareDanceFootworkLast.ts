import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionHumanDanceFootKey } from "@automovie/interface";

/**
 * The last key arrived by a second (the first when none has).
 */
export function prepareDanceFootworkLast(
  keys: readonly IAutoMovieMotionHumanDanceFootKey[],
): (t: number) => number {
  const arrivals: number[] = keys.map(
    (key: IAutoMovieMotionHumanDanceFootKey): number => key.time,
  );
  const firstAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      arrivals.length,
      (i: number): number => arrivals[i]!,
    );
  return (t: number): number => Math.max(0, firstAfter(t) - 1);
}
