import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMoviePreparedJointRotationFrame,
} from "@automovie/interface";

import { humanoidSwingTwistRange } from "../kinematics/swing-twist/humanoidSwingTwistRange";

/*
 * The frame a swing-twist gate reads a joint in: the caller's prepared one, or
 * the humanoid tables' for an entry that has none; nothing for an ungated
 * constraint.
 */
export function gatedRange(
  bone: AutoMovieHumanoidBone,
  constraint: IAutoMovieJointConstraint,
  rig: IAutoMoviePreparedJointRotationFrame | undefined,
): IAutoMoviePreparedJointRotationFrame | undefined {
  return constraint.swingTwist === undefined || constraint.swingTwist === null
    ? undefined
    : (rig ?? humanoidSwingTwistRange(bone, constraint));
}
