import type { AutoMovieHumanSide } from "@automovie/interface";

/** Choose the contralateral side. */
export function oppositeHumanSide(
  side: AutoMovieHumanSide,
): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}
