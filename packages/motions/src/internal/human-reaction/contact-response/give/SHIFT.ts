import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { provisional } from "./provisional";

/**
 * The hips' travel at full intensity, a share of the stature.
 */
export const SHIFT: IAutoMovieMotionHumanVariation.IRange = provisional(
  "shift",
  0.03,
  "",
  "a measured pelvis displacement under a push the feet hold",
);
