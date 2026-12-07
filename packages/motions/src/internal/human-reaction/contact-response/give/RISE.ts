import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { provisional } from "./provisional";

/**
 * Seconds to the peak.
 */
export const RISE: IAutoMovieMotionHumanVariation.IRange = provisional(
  "rise",
  0.12,
  "s",
  "a measured time to the peak of a contact give",
);
