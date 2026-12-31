import type { IAutoMovieVector3 } from "@automovie/interface";

import { add, dot } from "../vectors/vector3";

/**
 * Distance along `way` that brings a point of a section into the plane that halves the
 * turn to `next`.
 *
 * The section may be square to `way` or tilted.
 *
 * @param offset The point from the corner of the path.
 * @param way Unit direction of the length that ends at the corner.
 * @param next Unit direction of the length that starts there.
 * @returns Metres, or 0 where the path turns straight back and no plane halves it.
 */
export function mitreSlide(
  offset: IAutoMovieVector3,
  way: IAutoMovieVector3,
  next: IAutoMovieVector3,
): number {
  const sum: IAutoMovieVector3 = add(way, next);
  const share: number = dot(way, sum);
  return share > 0 ? -dot(offset, sum) / share : 0;
}
