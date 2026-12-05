import type { AutoMovieHumanSide } from "@automovie/interface";

/** Read the lateral axis sign, positive to the performer's left. */
export function humanSideSign(side: AutoMovieHumanSide): 1 | -1 {
  return side === "left" ? 1 : -1;
}
