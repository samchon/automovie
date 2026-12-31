import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurfaceCrossing } from "../surface-line/ISurfaceCrossing";
import type { ISurfaceLineBody } from "../surface-line/ISurfaceLineBody";
import { dot } from "../vectors/vector3/dot";

/**
 * Read how far a line runs from a point of a surface until it meets a solid.
 *
 * @param outward Unit normal of the surface.
 * @returns Metres, 0 where the point lies inside of the solid and `Infinity` where the line misses it.
 */
export function clearAlong(
  body: ISurfaceLineBody,
  from: IAutoMovieVector3,
  outward: IAutoMovieVector3,
): number {
  const first: ISurfaceCrossing | null = body.first(from, outward);
  if (first === null) return Infinity;
  // A line that first goes out has begun inside of the solid.
  return dot(first.normal, outward) >= 0 ? 0 : first.distance;
}
