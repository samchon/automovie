import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurfacePoints } from "./ISurfacePoints";
import { SURFACE_LEVEL } from "./SURFACE_LEVEL";
import { lowestPoints } from "./lowestPoints";

/**
 * Find where a surface is lowest along a normal, in its own axes.
 *
 * Where several points are equally low their mean stands for all of them. The rim of a disc
 * is lowest where it goes on farthest against the normal. A disc that lies flat is equally
 * low all around, and its middle stands for it.
 *
 * @param normal Unit direction upward.
 * @returns The lowest point without the radius of the balls. The surface touches a plane at
 *   that radius below it.
 */
export function touchSurface(
  { points, disc }: Pick<ISurfacePoints, "points" | "disc">,
  normal: IAutoMovieVector3,
): IAutoMovieVector3 {
  const { add, addScaled, dot, length, scale } = AutoMovieGeometryVector3;
  const lowest: readonly IAutoMovieVector3[] = lowestPoints({ points }, normal);
  const mean: IAutoMovieVector3 = scale(lowest.reduce(add), 1 / lowest.length);
  if (disc === null) return mean;
  const across: IAutoMovieVector3 = addScaled(
    normal,
    disc.axis,
    -dot(normal, disc.axis),
  );
  const lean: number = length(across);
  return lean <= SURFACE_LEVEL ? mean : addScaled(mean, across, -disc.radius / lean);
}
