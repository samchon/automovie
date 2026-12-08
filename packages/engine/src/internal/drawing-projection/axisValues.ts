import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * Yield one coordinate of each point, in order, for a range fold.
 */
export function* axisValues(
  points: readonly IAutoMovieVector3[],
  axis: "x" | "y" | "z",
): Generator<number, void, undefined> {
  for (const point of points) yield point[axis];
}
