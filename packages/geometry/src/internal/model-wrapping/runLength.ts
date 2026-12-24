import type { IAutoMovieVector3 } from "@automovie/interface";

import { distance } from "../vectors/vector3";

/** The length of a line through points, with the way back to the first where it is closed. */
export function runLength(
  points: readonly IAutoMovieVector3[],
  closed: boolean,
): number {
  let sum: number = closed ? distance(points.at(-1)!, points[0]!) : 0;
  for (let i: number = 1; i < points.length; ++i)
    sum += distance(points[i - 1]!, points[i]!);
  return sum;
}
