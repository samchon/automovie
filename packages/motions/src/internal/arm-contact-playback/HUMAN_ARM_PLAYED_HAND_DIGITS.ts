import type {
  AutoMovieHumanDigit,
  AutoMovieHumanSide,
} from "@automovie/interface";

/**
 * Each hand's digits, thumb first, as the posture names their goals.
 */
export const HUMAN_ARM_PLAYED_HAND_DIGITS: Readonly<
  Record<AutoMovieHumanSide, readonly AutoMovieHumanDigit[]>
> = {
  left: ["leftThumb", "leftIndex", "leftMiddle", "leftRing", "leftLittle"],
  right: [
    "rightThumb",
    "rightIndex",
    "rightMiddle",
    "rightRing",
    "rightLittle",
  ],
};
