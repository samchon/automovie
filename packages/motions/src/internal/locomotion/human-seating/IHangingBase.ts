import type {
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

/**
 * A hanging seated posture and its resolved pose.
 */
export interface IHangingBase {
  posture: IAutoMovieMotionHumanPosture;
  pose: IAutoMoviePose;
}
