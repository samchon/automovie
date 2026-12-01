import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import { prepareMotionIntervalLinear } from "./motionIntervalLinear";

/*
 * Minimum-jerk progress over a window given by its two seconds.
 * Parameter start: The window's opening second.
 * Parameter end: The window's closing second.
 * Returns: The Flash and Hogan share in [0,1] at a second on the same clock:
 * zero before the window, one after it.
 */
export function prepareMotionIntervalProgress(
  start: number,
  end: number,
): (t: number) => number {
  const ratio: (t: number) => number = prepareMotionIntervalLinear(start, end);
  return (t: number): number =>
    AutoMovieEngineMotionSampling.minimumJerkShare(ratio(t));
}
