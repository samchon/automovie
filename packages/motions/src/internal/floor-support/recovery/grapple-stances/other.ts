import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * Switch an authored lead side.
 */
export function other(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}
