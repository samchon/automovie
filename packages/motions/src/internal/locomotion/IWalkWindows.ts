import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

/**
 * The distinct events and contact windows on a gait's clock.
 */
export interface IWalkWindows {
  events: IAutoMovieMotionEvent[];
  contacts: IAutoMovieMotionHumanContactWindow[];
}
