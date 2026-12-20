import type { IAutoMovieMotionPerformance } from "../IAutoMovieMotionPerformance";

/**
 * A place another performer's placed action names, read when the action is
 * entered: the region of the performer that it strikes, or a point along the
 * blade it wields, from the grip toward its tip (its `tip` affordance, else
 * `point`), with the performer's heading on the floor as its axes.
 */
export interface IAutoMovieMotionFrameTargetAgainst {
  /** The variant. */
  type: "against";

  /** The anchor of the other performer's action. */
  against: IAutoMovieMotionPerformance.IActionKey;

  /**
   * What of it: the struck region of the performer (`struck`), refused when
   * the action strikes nothing of the performer, or a point of its blade
   * (`wielded`), refused when it wields none.
   */
  part: "struck" | "wielded";

  /**
   * How far a `wielded` point lies from the grip toward the tip, from 0 to 1.
   * Defaults to 0.5.
   *
   * @minimum 0
   * @maximum 1
   */
  share?: number;
}
