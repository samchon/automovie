import type { IAutoMovieMotionPropHold } from "./IAutoMovieMotionPropHold";

/** A prop taken in a hand, as data. */
export interface IAutoMovieMotionHumanPreparedHold
  extends Omit<IAutoMovieMotionPropHold, "capture"> {
  /** The staged interception; an ordinary hold when absent. */
  caught?: IAutoMovieMotionPropHold.ICapture;
}
