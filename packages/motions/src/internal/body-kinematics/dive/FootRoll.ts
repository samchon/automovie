import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

/**
 * A foot's placement rolled about its ball by an angle, degrees, toes down.
 */
export type FootRoll = (
  degrees: number,
) => IAutoMovieMotionHumanFoot.IPlacement;
