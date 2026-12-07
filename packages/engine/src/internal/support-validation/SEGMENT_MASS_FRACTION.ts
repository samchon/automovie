import { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * Fixed relative weights for the proximal-joint mass approximation, normalized
 * over resolved bones; minor bones use the 0.2 fallback.
 */
export const SEGMENT_MASS_FRACTION: Partial<Record<AutoMovieHumanoidBone, number>> = {
  hips: 14.2,
  spine: 13.9,
  chest: 15.6,
  upperChest: 6.0,
  neck: 1.1,
  head: 7.0,
  leftUpperArm: 2.8,
  rightUpperArm: 2.8,
  leftLowerArm: 1.6,
  rightLowerArm: 1.6,
  leftHand: 0.6,
  rightHand: 0.6,
  leftUpperLeg: 10.0,
  rightUpperLeg: 10.0,
  leftLowerLeg: 4.65,
  rightLowerLeg: 4.65,
  leftFoot: 1.45,
  rightFoot: 1.45,
};
