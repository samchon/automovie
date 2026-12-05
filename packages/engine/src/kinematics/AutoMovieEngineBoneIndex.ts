import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { HIPS_BONE_INDEX } from "../internal/skeleton-bones/HIPS_BONE_INDEX";

/**
 * The fixed index of each humanoid bone.
 *
 * Data of a pose's bones, joints or rates is an array read by this index, with
 * undefined at the bones the data does not have.
 */
export const AutoMovieEngineBoneIndex: Readonly<
  Record<AutoMovieHumanoidBone, number>
> = {
  hips: HIPS_BONE_INDEX,
  spine: 1,
  chest: 2,
  upperChest: 3,
  neck: 4,
  head: 5,
  leftEye: 6,
  rightEye: 7,
  jaw: 8,
  leftShoulder: 9,
  leftUpperArm: 10,
  leftLowerArm: 11,
  leftHand: 12,
  rightShoulder: 13,
  rightUpperArm: 14,
  rightLowerArm: 15,
  rightHand: 16,
  leftUpperLeg: 17,
  leftLowerLeg: 18,
  leftFoot: 19,
  leftToes: 20,
  rightUpperLeg: 21,
  rightLowerLeg: 22,
  rightFoot: 23,
  rightToes: 24,
  leftThumbMetacarpal: 25,
  leftThumbProximal: 26,
  leftThumbDistal: 27,
  leftIndexProximal: 28,
  leftIndexIntermediate: 29,
  leftIndexDistal: 30,
  leftMiddleProximal: 31,
  leftMiddleIntermediate: 32,
  leftMiddleDistal: 33,
  leftRingProximal: 34,
  leftRingIntermediate: 35,
  leftRingDistal: 36,
  leftLittleProximal: 37,
  leftLittleIntermediate: 38,
  leftLittleDistal: 39,
  rightThumbMetacarpal: 40,
  rightThumbProximal: 41,
  rightThumbDistal: 42,
  rightIndexProximal: 43,
  rightIndexIntermediate: 44,
  rightIndexDistal: 45,
  rightMiddleProximal: 46,
  rightMiddleIntermediate: 47,
  rightMiddleDistal: 48,
  rightRingProximal: 49,
  rightRingIntermediate: 50,
  rightRingDistal: 51,
  rightLittleProximal: 52,
  rightLittleIntermediate: 53,
  rightLittleDistal: 54,
};
