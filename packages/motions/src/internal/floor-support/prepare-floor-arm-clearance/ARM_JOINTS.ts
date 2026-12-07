import type { IAutoMoviePose } from "@automovie/interface";

import type { ArmJointAddress } from "./ArmJointAddress";

export const ARM_JOINTS: Partial<
  Record<IAutoMoviePose["joints"][number]["bone"], ArmJointAddress>
> = {
  leftUpperArm: ["left", "upper"],
  leftLowerArm: ["left", "lower"],
  leftHand: ["left", "hand"],
  rightUpperArm: ["right", "upper"],
  rightLowerArm: ["right", "lower"],
  rightHand: ["right", "hand"],
};
