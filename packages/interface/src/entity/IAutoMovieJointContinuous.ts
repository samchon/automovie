import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieJointCoupling } from "./IAutoMovieJointCoupling";
import type { IAutoMovieJointInterlock } from "./IAutoMovieJointInterlock";

/**
 * One unbounded turn about an axis, degrees.
 */
export interface IAutoMovieJointContinuous {
  /** The variant. */
  type: "continuous";

  /** The unit axis in the link's rest frame. */
  axis: IAutoMovieVector3;

  /** The joint that sets this one's value; set on its own when absent. */
  coupling?: IAutoMovieJointCoupling;

  /**
   * The joint that must allow this one to move (a bolt, a lock, a safety);
   * free whenever absent.
   */
  interlock?: IAutoMovieJointInterlock;
}
