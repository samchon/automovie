import { AutoMovieCoreMotionSampling } from "@automovie/core";

import type { IGazeLayerTransition } from "./IGazeLayerTransition";

/**
 * A part's minimum-jerk onset and return.
 */
export function prepareGazeLayerTransition(
  start: number,
  end: number | undefined,
): (t: number, duration: number) => IGazeLayerTransition {
  const { share }: ReturnType<
    typeof AutoMovieCoreMotionSampling.prepareMinimumJerk
  > = AutoMovieCoreMotionSampling.prepareMinimumJerk();
  return (t: number, duration: number): IGazeLayerTransition => ({
    onset: share((t - start) / duration),
    release: end === undefined ? 0 : share((t - end) / duration),
  });
}
