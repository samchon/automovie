import type { IAutoMovieMotionHumanBalance } from "./IAutoMovieMotionHumanBalance";

/**
 * A placed action's prepared balance, shared by its posture and audit. The
 * numeric bounds use seconds since that action's own time zero.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanBalanceWindow
  extends IAutoMovieMotionHumanBalance.IInterval {
  /** The body part that performs the shift. */
  by: IAutoMovieMotionHumanBalance.Part;

  /**
   * The eligible support phase when only part of the authored interval can
   * move the selected part.
   */
  phase?: IAutoMovieMotionHumanBalance.IInterval;

  /**
   * The full share of the needed shift before easing, from 0 to 1.
   *
   * @minimum 0
   * @maximum 1
   */
  weight: number;

  /** Durations of the opening and closing blends in seconds. */
  ramp: IAutoMovieMotionHumanBalance.IRamp;
}
