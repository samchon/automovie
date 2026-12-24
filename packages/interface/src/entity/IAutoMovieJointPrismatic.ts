import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieJointCoupling } from "./IAutoMovieJointCoupling";
import type { IAutoMovieJointInterlock } from "./IAutoMovieJointInterlock";
import type { IAutoMovieJointLimitRange } from "./IAutoMovieJointLimitRange";

/**
 * One translational degree of freedom.
 *
 * @todo Waits for the engine's one joint family, whose numbered coordinates
 *   each have an axis, a range and a unit. Then that joint replaces this type.
 */
export interface IAutoMovieJointPrismatic {
  /** The variant. */
  type: "prismatic";

  /** The unit axis in the link's rest frame. */
  axis: IAutoMovieVector3;

  /** The allowed travel, metres, from the rest transform. */
  limit: IAutoMovieJointLimitRange;

  /** The joint that sets this one's value; set on its own when absent. */
  coupling?: IAutoMovieJointCoupling;

  /**
   * The joint that must allow this one to move (a bolt, a lock, a safety);
   * free whenever absent.
   */
  interlock?: IAutoMovieJointInterlock;
}
