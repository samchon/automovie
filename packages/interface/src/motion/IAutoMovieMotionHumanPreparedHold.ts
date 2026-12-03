import type { IAutoMovieMotionPropHold } from "./IAutoMovieMotionPropHold";
import type { IAutoMovieMotionPropLaunch } from "./IAutoMovieMotionPropLaunch";

/** A prop taken in a hand, as data. */
export interface IAutoMovieMotionHumanPreparedHold extends Omit<
  IAutoMovieMotionPropHold,
  "capture"
> {
  /** The staged interception; an ordinary hold when absent. */
  caught?: IAutoMovieMotionPropHold.ICapture;

  /** This action's rebound whose displayed endpoint the returning hand takes. */
  rebound?: IAutoMovieMotionPropLaunch;
}
