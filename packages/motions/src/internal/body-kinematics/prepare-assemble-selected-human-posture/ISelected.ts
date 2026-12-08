import type {
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

export interface ISelected extends Omit<
  IAutoMovieMotionHumanPosture.IAssembled,
  "pose"
> {
  /** The root and clamped direct joints of the selected bones. */
  pose: IAutoMoviePose;
}
