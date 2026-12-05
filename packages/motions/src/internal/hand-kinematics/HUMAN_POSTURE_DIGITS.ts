import type { AutoMovieHumanDigit } from "@automovie/interface";

/**
 * The digits of a posture, the left hand first, each thumb to little finger.
 */
export const HUMAN_POSTURE_DIGITS = [
  "leftThumb",
  "leftIndex",
  "leftMiddle",
  "leftRing",
  "leftLittle",
  "rightThumb",
  "rightIndex",
  "rightMiddle",
  "rightRing",
  "rightLittle",
] as const satisfies readonly NonNullable<AutoMovieHumanDigit>[];
