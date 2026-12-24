import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieMotionHumanHandSequencePose,
} from "@automovie/interface";

export function digitChains(side: AutoMovieHumanSide):
  Record<IAutoMovieMotionHumanHandSequencePose["digit"], readonly [Bone, Bone, Bone]> {
  return {
    thumb: [
      `${side}ThumbMetacarpal`,
      `${side}ThumbProximal`,
      `${side}ThumbDistal`,
    ],
    index: [
      `${side}IndexProximal`,
      `${side}IndexIntermediate`,
      `${side}IndexDistal`,
    ],
    middle: [
      `${side}MiddleProximal`,
      `${side}MiddleIntermediate`,
      `${side}MiddleDistal`,
    ],
    ring: [
      `${side}RingProximal`,
      `${side}RingIntermediate`,
      `${side}RingDistal`,
    ],
    little: [
      `${side}LittleProximal`,
      `${side}LittleIntermediate`,
      `${side}LittleDistal`,
    ],
  };
}
