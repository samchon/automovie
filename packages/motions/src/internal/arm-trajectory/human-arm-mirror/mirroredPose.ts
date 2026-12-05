import type { AutoMovieHumanoidBone } from "@automovie/interface";
import type { IHumanArmBase } from "../kinematics/IHumanArmBase";

import { flip as humanArmMirrorFlip } from "./flip";
import { turn as humanArmMirrorTurn } from "./turn";
import { opposite as humanArmMirrorOpposite } from "./opposite";

/**
 * A pose's mirror image: the root reflected, each side's joint read on the
 * other side, and each middle joint's abduction and twist negated.
 */
export function mirroredPose(pose: IHumanArmBase["pose"]): IHumanArmBase["pose"] {
  return {
    ...pose,
    root:
      pose.root === null
        ? null
        : {
            ...pose.root,
            translation: humanArmMirrorFlip(pose.root.translation),
            rotation: humanArmMirrorTurn(pose.root.rotation),
          },
    joints: pose.joints.map(
      (joint: IHumanArmBase["pose"]["joints"][number]) => {
        const bone: AutoMovieHumanoidBone = humanArmMirrorOpposite(joint.bone);
        return bone !== joint.bone
          ? { ...joint, bone }
          : {
              ...joint,
              abduction: joint.abduction === null ? null : -joint.abduction,
              twist: joint.twist === null ? null : -joint.twist,
            };
      },
    ),
  };
}
