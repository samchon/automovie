import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { timed } from "./timed";

/**
 * Seconds from the legs' giving way to the first landing.
 */
export const LANDED: IAutoMovieMotionHumanVariation.IRange = timed(
  "landed",
  0.45,
  "a measured collapse knee- or seat-contact time",
);
