import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { timed } from "./timed";

/**
 * Seconds from the first landing to a protective body's hands on the floor,
 * before its trunk: 0.6 of the time to lying.
 */
export const HANDS: IAutoMovieMotionHumanVariation.IRange = timed(
  "hands",
  0.39,
  "a measured time from a collapse's knee contact to its hands' contact",
);
