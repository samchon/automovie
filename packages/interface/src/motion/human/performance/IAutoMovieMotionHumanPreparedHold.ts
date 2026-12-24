import type { IAutoMovieMotionPropHold } from "../../entity/prop/IAutoMovieMotionPropHold";
import type { IAutoMovieMotionPropLaunch } from "../../entity/prop/IAutoMovieMotionPropLaunch";

/**
 * A prop taken in a hand, as data.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPreparedHold extends Omit<
  IAutoMovieMotionPropHold,
  "capture"
> {
  /** The staged interception; an ordinary hold when absent. */
  caught?: IAutoMovieMotionPropHold.ICapture;

  /** This action's rebound whose displayed endpoint the returning hand takes. */
  rebound?: IAutoMovieMotionPropLaunch;
}
