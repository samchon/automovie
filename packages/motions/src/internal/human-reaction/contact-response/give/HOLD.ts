import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { provisional } from "./provisional";

/**
 * Seconds held at the peak.
 */
export const HOLD: IAutoMovieMotionHumanVariation.IRange = provisional(
  "hold",
  0.15,
  "s",
  "a measured hold at the peak of a contact give",
);
