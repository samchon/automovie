import type {
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

/** The fitted route and the clock on which its tracks can be played. */
export interface IFittedCourse {
  readonly phases: IAutoMovieMotionHumanPhases<string>;
  readonly base: IAutoMovieMotionHumanPreparedPart;
}
