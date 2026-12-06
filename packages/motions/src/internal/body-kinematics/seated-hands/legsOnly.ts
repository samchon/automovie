import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * Preserve the public spread-then-leg-read order and its original
 * present-goal observations.
 */
export function legsOnly(
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture["limbs"] {
  return {
    ...(posture.limbs.leftLeg === undefined
      ? {}
      : { leftLeg: posture.limbs.leftLeg }),
    ...(posture.limbs.rightLeg === undefined
      ? {}
      : { rightLeg: posture.limbs.rightLeg }),
  };
}
