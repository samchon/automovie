import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
} from "@automovie/interface";

/** The wearable path and its natural clock before caller placement. */
export interface IThreadPlan {
  measure: IAutoMovieMotionHumanReach.IThreadMeasure;
  plan(
    times: IAutoMovieMotionHumanReach.IThreadMeasure,
  ): IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, null>;
}
