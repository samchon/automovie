import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * The other side.
 */
export function mirrorHumanSide(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}
