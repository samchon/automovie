import type { IAutoMovieVector3 } from "@automovie/interface";

import { horizontalDistance } from "../vectors/vector3/horizontalDistance";

/** Sum the horizontal length of a route in metres. */
export function planLength(path: readonly IAutoMovieVector3[]): number {
  let length: number = 0;
  for (let index: number = 1; index < path.length; ++index)
    length += horizontalDistance(path[index - 1]!, path[index]!);
  return length;
}
