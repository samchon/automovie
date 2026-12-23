import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionBranch } from "../motion/command/movement/IAutoMovieMotionBranch";
import type { IAutoMovieJointCoupling } from "./IAutoMovieJointCoupling";
import type { IAutoMovieJointInterlock } from "./IAutoMovieJointInterlock";
import type { IAutoMovieJointLimitRange } from "./IAutoMovieJointLimitRange";

/**
 * One bounded rotational degree of freedom.
 *
 * @todo Waits for the engine's one joint family, whose numbered coordinates
 *   each have an axis, a range and a unit. Then that joint replaces this type.
 */
export interface IAutoMovieJointRevolute {
  /** The variant. */
  type: "revolute";

  /** The unit axis in the link's rest frame. */
  axis: IAutoMovieVector3;

  /** The allowed turn, degrees, from the rest transform. */
  limit: IAutoMovieJointLimitRange;

  /** The joint that sets this one's value; set on its own when absent. */
  coupling?: IAutoMovieJointCoupling;

  /**
   * The joint that must allow this one to move (a bolt, a lock, a safety);
   * free whenever absent.
   */
  interlock?: IAutoMovieJointInterlock;

  /** The limb it turns as a beam along the link's `+X`, as its model states. */
  beam?: IAutoMovieMotionBranch;
}
