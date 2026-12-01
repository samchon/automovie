import type { AutoMovieHumanLimb, AutoMovieHumanoidBone } from "@automovie/interface";

/*
 * Fixed demanded limb outputs; FK still admits all joints and computes every
 * required ancestor.
 */
export const HUMAN_WEAPON_ENDS: Readonly<
  Record<AutoMovieHumanLimb, readonly AutoMovieHumanoidBone[]>
> = {
  leftArm: [
    "leftUpperArm",
    "leftLowerArm",
    "leftHand",
  ],
  rightArm: [
    "rightUpperArm",
    "rightLowerArm",
    "rightHand",
  ],
  leftLeg: [
    "leftUpperLeg",
    "leftLowerLeg",
    "leftFoot",
  ],
  rightLeg: [
    "rightUpperLeg",
    "rightLowerLeg",
    "rightFoot",
  ],
};
