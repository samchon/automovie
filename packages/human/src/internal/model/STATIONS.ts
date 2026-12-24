import type {
  AutoMovieHumanJointName,
  IAutoMovieBodyMeasure,
} from "@automovie/interface";

export const STATIONS = {
  hipHeight: ["leftUpperLeg", "rightUpperLeg"],
  hipHalfWidth: ["leftUpperLeg", "rightUpperLeg"],
  waistHeight: ["spine"],
  chestHeight: ["chest"],
  neckHeight: ["neck"],
  headHeight: ["head"],
  eyeHeight: ["leftEye", "rightEye"],
  shoulderHeight: ["leftUpperArm", "rightUpperArm"],
  shoulderHalfWidth: ["leftUpperArm", "rightUpperArm"],
  upperArm: ["leftUpperArm", "leftLowerArm", "rightUpperArm", "rightLowerArm"],
  forearm: ["leftLowerArm", "leftHand", "rightLowerArm", "rightHand"],
  hand: ["leftHand", "leftMiddleDistal", "rightHand", "rightMiddleDistal"],
  thigh: ["leftUpperLeg", "leftLowerLeg", "rightUpperLeg", "rightLowerLeg"],
  shank: ["leftLowerLeg", "leftFoot", "rightLowerLeg", "rightFoot"],
  ankleHeight: ["leftFoot", "rightFoot"],
} as const satisfies Partial<Record<keyof IAutoMovieBodyMeasure, readonly AutoMovieHumanJointName[]>>;
