import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { provisional } from "./provisional";

/**
 * The head's roll with the turn at full intensity, degrees.
 */
export const TILT: IAutoMovieMotionHumanVariation.IRange = provisional(
  "tilt",
  8,
  "degrees",
  "a measured head roll under a stage slap",
);
