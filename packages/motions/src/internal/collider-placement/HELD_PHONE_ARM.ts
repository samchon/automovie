import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

/**
 * The bones of an arm and its hand, by the holding side: the upper arm, the
 * forearm, the hand and the fifteen bones of the digits.
 */
export const HELD_PHONE_ARM: Readonly<
  Record<AutoMovieHumanSide, Readonly<Partial<Record<AutoMovieHumanoidBone, true>>>>
> = {
  left: {
    leftUpperArm: true,
    leftLowerArm: true,
    leftHand: true,
    leftThumbMetacarpal: true,
    leftThumbProximal: true,
    leftThumbDistal: true,
    leftIndexProximal: true,
    leftIndexIntermediate: true,
    leftIndexDistal: true,
    leftMiddleProximal: true,
    leftMiddleIntermediate: true,
    leftMiddleDistal: true,
    leftRingProximal: true,
    leftRingIntermediate: true,
    leftRingDistal: true,
    leftLittleProximal: true,
    leftLittleIntermediate: true,
    leftLittleDistal: true,
  },
  right: {
    rightUpperArm: true,
    rightLowerArm: true,
    rightHand: true,
    rightThumbMetacarpal: true,
    rightThumbProximal: true,
    rightThumbDistal: true,
    rightIndexProximal: true,
    rightIndexIntermediate: true,
    rightIndexDistal: true,
    rightMiddleProximal: true,
    rightMiddleIntermediate: true,
    rightMiddleDistal: true,
    rightRingProximal: true,
    rightRingIntermediate: true,
    rightRingDistal: true,
    rightLittleProximal: true,
    rightLittleIntermediate: true,
    rightLittleDistal: true,
  },
};
