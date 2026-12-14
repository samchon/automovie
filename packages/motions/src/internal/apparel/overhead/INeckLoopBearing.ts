import type { IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";

/** Fitted grips and the assistant's early release time in action seconds. */
export interface INeckLoopBearing {
  part: IAutoMovieMotionHumanPreparedPart;
  assistRelease?: number;
}
