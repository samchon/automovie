import type {
  IAutoMovieJointConstraint,
  IAutoMoviePreparedJointRotationFrame,
} from "@automovie/interface";

import { DEFAULT_JOINT_AXES } from "../kinematics/joint-axes/DEFAULT_JOINT_AXES";
import { prepareSwingTwistRange } from "../kinematics/swing-twist/prepareSwingTwistRange";
import { swingTwistRangeFromAxes } from "../kinematics/swing-twist/swingTwistRangeFromAxes";

/**
 * The frame a swing-twist gate reads a joint in: the caller's prepared one, else the one that
 * the limit itself states, else the default basis. None for an ungated constraint.
 */
export function gatedRange(
  constraint: IAutoMovieJointConstraint,
  rig?: IAutoMoviePreparedJointRotationFrame,
): IAutoMoviePreparedJointRotationFrame | undefined {
  return constraint.swingTwist === undefined || constraint.swingTwist === null
    ? undefined
    : (rig ??
        prepareSwingTwistRange(
          swingTwistRangeFromAxes(undefined, constraint) ?? { axes: DEFAULT_JOINT_AXES },
          constraint,
        ));
}