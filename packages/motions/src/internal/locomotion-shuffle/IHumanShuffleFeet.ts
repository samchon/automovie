import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Where a stance stands between two steps.
 */
export interface IHumanShuffleFeet {
  /** The left foot. */
  left: IAutoMovieMotionHumanFoot.IPlacement;

  /** The right foot. */
  right: IAutoMovieMotionHumanFoot.IPlacement;

  /** The centre the step to here turned about; the entry's has none. */
  centre?: IAutoMovieVector3;
}
