import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { provisional } from "./provisional";

/**
 * The head's turn off the facing at full intensity, degrees, inside the
 * neck's rotation of about 80 degrees each way.
 */
export const TURN: IAutoMovieMotionHumanVariation.IRange = provisional(
  "turn",
  45,
  "degrees",
  "a measured head rotation under a stage slap",
);
