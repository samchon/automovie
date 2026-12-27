import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Reflect a point in the midplane. One that lies in it stays as it is. */
export function reflectHumanPoint(
  [left, up, ahead]: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [0 - left, up, ahead];
}
