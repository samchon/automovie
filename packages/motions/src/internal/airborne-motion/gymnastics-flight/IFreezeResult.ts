import type {
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

/**
 * The record of `IFreezeResult`'s site.
 */
export type IFreezeResult = {
  posture: IAutoMovieMotionHumanPosture;
  pose: IAutoMoviePose;
};
