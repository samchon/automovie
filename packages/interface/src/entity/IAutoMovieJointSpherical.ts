import type { IAutoMovieJointAxes } from "../skeleton/IAutoMovieJointAxes";
import type { IAutoMovieJointLimitRotation } from "./IAutoMovieJointLimitRotation";

/**
 * Three turns about the link's origin, degrees, each with its own axis and range.
 *
 * Their names are readings of the three axes and no parts of a body: `flexion`
 * is the first swing, `abduction` the second and `twist` the turn about the
 * link's own length.
 */
export interface IAutoMovieJointSpherical {
  /** The variant. */
  type: "spherical";

  /**
   * The local axes the joint's flexion, abduction and twist readings turn
   * about, in the link's rest frame.
   */
  axes: IAutoMovieJointAxes;

  /** The range of each turn; `free` for none. */
  limit: IAutoMovieJointLimitRotation;
}
