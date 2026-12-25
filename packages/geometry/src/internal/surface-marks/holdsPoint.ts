import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISpan } from "./ISpan";

/** Whether a point lies in a box or within a distance of it. */
export function holdsPoint(
  { least, most }: ISpan,
  { x, y, z }: IAutoMovieVector3,
  within: number,
): boolean {
  return x >= least[0]! - within && x <= most[0]! + within &&
    y >= least[1]! - within && y <= most[1]! + within &&
    z >= least[2]! - within && z <= most[2]! + within;
}
