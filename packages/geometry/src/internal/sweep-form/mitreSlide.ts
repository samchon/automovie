import type { IAutoMovieVector3 } from "@automovie/interface";

import { add, dot } from "../vectors/vector3";

/**
 * Distance along `way` that brings a point of the square section into the plane that
 * halves the turn to `next`.
 *
 * @param offset The point from the corner of the path.
 * @returns Metres, or 0 where the path turns straight back and no plane halves it.
 */
export function mitreSlide(
  offset: IAutoMovieVector3,
  way: IAutoMovieVector3,
  next: IAutoMovieVector3,
): number {
  const share: number = dot(way, add(way, next));
  return share > 0 ? -dot(offset, next) / share : 0;
}
