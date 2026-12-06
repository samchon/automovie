import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The record of `IPrepareRollResult2`'s site.
 */
export type IPrepareRollResult2 = {
  placement: IAutoMovieMotionHumanFoot.IPlacement;
  toes: number;
  mtp: IAutoMovieVector3;
};
