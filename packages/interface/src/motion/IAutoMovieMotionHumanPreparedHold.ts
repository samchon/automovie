import type { IAutoMovieMotionPropHold } from "./IAutoMovieMotionPropHold";
import type { IAutoMovieMotionPropLaunch } from "./IAutoMovieMotionPropLaunch";

/** A prop taken in a hand, as data. */
export interface IAutoMovieMotionHumanPreparedHold
  extends Omit<IAutoMovieMotionPropHold, "capture"> {
  /** The flight it is caught from; taken at rest when absent. */
  caught?: IAutoMovieMotionPropLaunch;
}
