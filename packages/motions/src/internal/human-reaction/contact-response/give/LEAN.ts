import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { provisional } from "./provisional";

/**
 * The trunk's tilt at full intensity, degrees: a quarter of the 45 degree
 * forward pitch at which a reacher steps instead.
 */
export const LEAN: IAutoMovieMotionHumanVariation.IRange = provisional(
  "lean",
  11.25,
  "degrees",
  "a measured trunk excursion under a push the feet hold",
);
