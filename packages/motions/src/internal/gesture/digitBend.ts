import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

const JOINTS = {
  Thumb: ["ThumbMetacarpal", "ThumbProximal", "ThumbDistal"],
  Index: ["IndexProximal", "IndexIntermediate", "IndexDistal"],
  Middle: ["MiddleProximal", "MiddleIntermediate", "MiddleDistal"],
  Ring: ["RingProximal", "RingIntermediate", "RingDistal"],
  Little: ["LittleProximal", "LittleIntermediate", "LittleDistal"],
} as const;

/**
 * The added angles of some digits of the hands, to swing over the shape the hand
 * holds.
 *
 * @param sides The hands.
 * @param digits The digits that bend.
 * @param flexion Degrees added from the knuckle to the tip.
 * @returns The angles by bone.
 */
export function digitBend(
  sides: readonly AutoMovieHumanSide[],
  digits: readonly digitBend.Digit[],
  flexion: readonly [number, number, number],
): IAutoMovieMotionHumanPose.Angles {
  return Object.fromEntries(sides.flatMap((side) => digits.flatMap((digit) =>
    JOINTS[digit].map((
      joint,
      i,
    ): [AutoMovieHumanoidBone, readonly [number, number, number]] =>
      [`${side}${joint}`, [flexion[i]!, 0, 0]]))));
}

/** Companion types of {@link digitBend}. */
export namespace digitBend {
  /** A digit of the hand. */
  export type Digit = keyof typeof JOINTS;
}
