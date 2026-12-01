import type { IAutoMovieMotionHumanBodyFitTypesBalanceFeet } from "./IAutoMovieMotionHumanBodyFitTypesBalanceFeet";
import type { IAutoMovieMotionHumanBodyFitTypesBalanceParts } from "./IAutoMovieMotionHumanBodyFitTypesBalanceParts";

/**
 * The base of support the centre of mass is kept over: the feet's bearing
 * outline, or the hull of the named bearing parts.
 */
export type IAutoMovieMotionHumanBodyFitTypesBalance =
  | IAutoMovieMotionHumanBodyFitTypesBalanceFeet
  | IAutoMovieMotionHumanBodyFitTypesBalanceParts;
