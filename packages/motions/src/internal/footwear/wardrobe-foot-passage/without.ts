import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * A posture's limb goals without the leg of a side's.
 */
export function without(
  limbs: IAutoMovieMotionHumanPosture["limbs"],
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanPosture["limbs"] {
  const kept: IAutoMovieMotionHumanPosture["limbs"] = { ...limbs };
  if (side === "left") delete kept.leftLeg;
  else delete kept.rightLeg;
  return kept;
}
