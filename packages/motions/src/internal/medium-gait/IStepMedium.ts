import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";

/** A level route's gait in its media, and the lean the media add to its plan. */
export interface IStepMedium {
  /** The gait at the pace and clearance the media allow. */
  gait: IAutoMovieMotionHumanWalkGait;

  /** Add the media's lean to the planned walk. */
  apply(plan: IAutoMovieMotionHumanActionPlan): IAutoMovieMotionHumanActionPlan;
}
