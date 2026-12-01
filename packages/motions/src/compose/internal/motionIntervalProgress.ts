import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import { motionIntervalLinear } from "./motionIntervalLinear";

/*
 * Minimum-jerk progress over a window given by its two seconds.
 * Parameter from: The window's opening second.
 * Parameter to: The window's closing second.
 * Parameter seconds: The second read, on the same clock.
 * Returns: The Flash and Hogan share in [0,1]: zero before the window, one
 * after it.
 */
export function motionIntervalProgress(from: number, to: number, seconds: number): number {
  return AutoMovieEngineMotionSampling.minimumJerkShare(
    motionIntervalLinear(from, to, seconds),
  );
}
