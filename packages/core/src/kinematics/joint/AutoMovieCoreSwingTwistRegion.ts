import {
  type IAutoMovieJointConstraint,
  type IAutoMovieJointRotationFrame,
  type IAutoMovieSwingTwistRegion,
} from "@automovie/interface";

import { prepareSwingTwistRegion } from "../../internal/kinematics/swing-twist-region/prepareSwingTwistRegion";

/**
 * The swing region of a ball joint: the farthest the limb may point from its
 * rest direction along each great circle, read once off the constraint's
 * flexion and abduction intervals and kept.
 *
 * The region is the star of the directions the intervals reach with no twist
 * (and the constraint's `swingDeg`), widened for a proximal twist by the reach
 * of every twist in its interval, and raised so it turns no faster than `SLOPE`
 * with the azimuth. `swingTwistRange` reads its radius and brings a rotation
 * back into it.
 */
export namespace AutoMovieCoreSwingTwistRegion {
  /**
   * Build the region of a constraint on a joint's frame.
   *
   * Each call scans every ray, so a joint is prepared once and carries its
   * region (`IAutoMoviePreparedJointRotationFrame.region`).
   *
   * @param constraint The constraint.
   * @param joint The joint's axes and rest frame.
   * @returns The region.
   */
  export function prepare(
    constraint: IAutoMovieJointConstraint,
    joint: IAutoMovieJointRotationFrame,
  ): IAutoMovieSwingTwistRegion {
    return prepareSwingTwistRegion(constraint, joint);
  }
}
