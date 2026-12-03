import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

/** Native source seconds and a placement that builds the translated part. */
export interface IPreparedStepFollow {
  events: readonly IAutoMovieMotionEvent[];
  place(): IAutoMovieMotionHumanPreparedPart;
}
