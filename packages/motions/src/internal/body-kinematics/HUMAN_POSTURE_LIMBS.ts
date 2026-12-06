import type { AutoMovieHumanLimb } from "@automovie/interface";

/**
 * The limbs of a posture, in order.
 */
export const HUMAN_POSTURE_LIMBS = [
  "leftArm",
  "rightArm",
  "leftLeg",
  "rightLeg",
] as const satisfies readonly NonNullable<AutoMovieHumanLimb>[];
