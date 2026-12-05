import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { Handover } from "./Handover";

/** Prepare the next grip start after a second, when it comes before the next event. */
export function prepareHandover(
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
): Handover {
  const firstAfter: (time: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      grips.length,
      (index: number): number => grips[index]!.start,
    );
  return (time: number, next: number | undefined): number | undefined => {
    const grip: IAutoMovieMotionHumanPerformanceState.IGrip | undefined =
      grips[firstAfter(time)];
    return grip !== undefined && grip.start < (next ?? Infinity)
      ? grip.start
      : next;
  };
}
