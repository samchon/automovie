import type { IAutoMovieJointAxes } from "../skeleton/IAutoMovieJointAxes";
import type { IAutoMovieJointLimitRotation } from "./IAutoMovieJointLimitRotation";

/** Three rotational degrees of freedom about the link's origin. */
export interface IAutoMovieJointSpherical {
  /** The variant. */
  type: "spherical";

  /**
   * The local axes the joint's flexion, abduction and twist readings turn
   * about, in the link's rest frame.
   */
  axes: IAutoMovieJointAxes;

  /** The rotational limit; `free` for none. */
  limit: IAutoMovieJointLimitRotation;

  /**
   * Axes this joint may not turn about, as Unreal's full-body IK locks a
   * bone's rotation per axis; none when absent.
   */
  locked?: ("flexion" | "abduction" | "twist")[];
}
