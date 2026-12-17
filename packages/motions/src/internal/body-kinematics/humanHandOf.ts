import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * A side's hand bone.
 */
export function humanHandOf(
  side: AutoMovieHumanSide,
): "leftHand" | "rightHand" {
  return side === "left" ? "leftHand" : "rightHand";
}
