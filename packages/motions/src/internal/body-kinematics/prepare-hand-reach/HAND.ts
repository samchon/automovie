import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

/**
 * The bones of a hand: the wrist and the fifteen bones of the digits, by the
 * side.
 */
export const HAND: Readonly<
  Record<
    AutoMovieHumanSide,
    Readonly<Partial<Record<AutoMovieHumanoidBone, true>>>
  >
> = {
  left: {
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
