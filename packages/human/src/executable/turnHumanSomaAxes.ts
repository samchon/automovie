import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** A vector of SOMA-X's frame, +X left, +Y up and +Z forward, in Human axes. */
export function turnHumanSomaAxes(
  x: number,
  y: number,
  z: number,
): AutoMovieVector3Tuple {
  return [z, y, -x];
}
