import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

/**
 * A side's hand.
 */
export function handOf(side: AutoMovieHumanSide): AutoMovieHumanoidBone {
  return side === "left" ? "leftHand" : "rightHand";
}
