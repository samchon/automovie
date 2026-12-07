import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { provisional } from "./provisional";

/**
 * Seconds of the return.
 */
export const RETURN: IAutoMovieMotionHumanVariation.IRange = provisional(
  "return",
  0.45,
  "s",
  "a measured recovery time after a contact give",
);
