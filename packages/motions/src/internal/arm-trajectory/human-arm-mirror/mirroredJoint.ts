import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
} from "@automovie/interface";

import { opposite as humanArmMirrorOpposite } from "./opposite";

/**
 * A joint's mirror image: a side's joint read on the other side, a middle
 * joint's abduction and twist negated.
 */
export function mirroredJoint(joint: IAutoMovieJointPose): IAutoMovieJointPose {
  const bone: AutoMovieHumanoidBone = humanArmMirrorOpposite(joint.bone);
  return bone !== joint.bone
    ? {
        bone,
        flexion: joint.flexion,
        abduction: joint.abduction,
        twist: joint.twist,
      }
    : {
        bone: joint.bone,
        flexion: joint.flexion,
        abduction: joint.abduction === null ? null : -joint.abduction,
        twist: joint.twist === null ? null : -joint.twist,
      };
}
