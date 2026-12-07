import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
  IAutoMovieResolvedBones,
  IAutoMoviePose,
} from "@automovie/interface";

/**
 * Actual canonical observations used during one synchronous crawl-descent
 * solve.
 */
export interface IReading {
  /**
   * The current two shoulders' midpoint, world metres.
   */
  shoulders(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3;

  /**
   * The current two knee frames after the original complete limb/digit solve.
   */
  knees(posture: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBones;

  /**
   * The current complete canonical pose, for the solved arms at hands-down.
   */
  pose(posture: IAutoMovieMotionHumanPosture): IAutoMoviePose;
}
