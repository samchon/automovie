import { AutoMovieEngineMotionWarp } from "../../motion/AutoMovieEngineMotionWarp";

/**
 * Prepare the minimum-jerk translation weight over local seconds.
 */
export function warpPrepareShare(
  start: number,
  end: number,
): (t: number) => number {
  return AutoMovieEngineMotionWarp.prepareTurn(start, end, 1);
}
