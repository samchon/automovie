import type { AutoMovieHumanLimb, AutoMovieHumanoidBone } from "@automovie/interface";

/** The chain of each limb from its ball joint to its end. */
export const BODY_LIMBS: Readonly<Record<AutoMovieHumanLimb,
  readonly [upper: AutoMovieHumanoidBone, lower: AutoMovieHumanoidBone, end: AutoMovieHumanoidBone]>> = {
  leftArm: ["leftUpperArm", "leftLowerArm", "leftHand"],
  rightArm: ["rightUpperArm", "rightLowerArm", "rightHand"],
  leftLeg: ["leftUpperLeg", "leftLowerLeg", "leftFoot"],
  rightLeg: ["rightUpperLeg", "rightLowerLeg", "rightFoot"],
};
