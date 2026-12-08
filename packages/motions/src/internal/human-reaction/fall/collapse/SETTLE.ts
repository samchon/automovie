import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { timed } from "./timed";

/**
 * Seconds from the hands' contact to the body's being down.
 */
export const SETTLE: IAutoMovieMotionHumanVariation.IRange = timed(
  "settle",
  0.26,
  "a measured time from a collapse's hands' contact to lying",
);
