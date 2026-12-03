import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

/*
 * The bones a limb's goal sets, from the limb's root.
 */
export const HUMAN_CHAIN_LIMB_BONES: Readonly<
  Record<AutoMovieHumanLimb, readonly AutoMovieHumanoidBone[]>
> = {
  leftArm: ["leftUpperArm", "leftLowerArm", "leftHand"],
  rightArm: ["rightUpperArm", "rightLowerArm", "rightHand"],
  leftLeg: ["leftUpperLeg", "leftLowerLeg", "leftFoot"],
  rightLeg: ["rightUpperLeg", "rightLowerLeg", "rightFoot"],
};
