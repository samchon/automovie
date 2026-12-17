import type { IHumanArmBase } from "../kinematics/IHumanArmBase";
import { mirroredJoint } from "./mirroredJoint";
import { mirroredRoot } from "./mirroredRoot";

/**
 * A pose's mirror image: the root reflected, each side's joint read on the
 * other side, and each middle joint's abduction and twist negated.
 */
export function mirroredPose(
  pose: IHumanArmBase["pose"],
): IHumanArmBase["pose"] {
  return {
    ...pose,
    root: mirroredRoot(pose.root),
    joints: pose.joints.map(mirroredJoint),
  };
}
