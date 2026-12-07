import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * Each limb goal's limb, end joint and bending joint.
 */
export const HUMAN_HOLD_MESH_LIMBS: readonly (readonly [
  keyof IAutoMovieMotionHumanPosture["limbs"],
  AutoMovieHumanoidBone,
  AutoMovieHumanoidBone,
])[] = [
  ["leftArm", "leftHand", "leftLowerArm"],
  ["rightArm", "rightHand", "rightLowerArm"],
  ["leftLeg", "leftFoot", "leftLowerLeg"],
  ["rightLeg", "rightFoot", "rightLowerLeg"],
];
