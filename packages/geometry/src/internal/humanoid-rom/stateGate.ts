import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

import { HUMANOID_JOINT_AXES } from "../kinematics/joint-axes/HUMANOID_JOINT_AXES";
import { HUMANOID_REST_FRAMES } from "./HUMANOID_REST_FRAMES";

/** State on a limit of swing and twist the axes and the rest frame of its bone, and its measured border. */
export function stateGate(
  bone: AutoMovieHumanoidBone,
  constraint: IAutoMovieJointConstraint,
  border?: readonly number[],
): IAutoMovieJointConstraint {
  const { swingTwist } = constraint;
  if (swingTwist === undefined || swingTwist === null) return constraint;
  const axes = HUMANOID_JOINT_AXES[bone];
  const frame = HUMANOID_REST_FRAMES[bone];
  return {
    ...constraint,
    swingTwist: {
      ...swingTwist,
      ...(axes === undefined ? {} : { axes }),
      ...(frame === undefined ? {} : { frame }),
      ...(border === undefined ? {} : { border }),
    },
  };
}