import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurfacePoints } from "./ISurfacePoints";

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
  const heights: readonly number[] = points.map(
    (point: IAutoMovieVector3): number => dot(normal, point),
  );
  const least: number = Math.min(...heights);
  const size: number = Math.max(...points.map(length));
  const lowest: readonly IAutoMovieVector3[] = points.filter(
    (_, index: number): boolean => heights[index]! - least <= LEVEL * size,
  );
  const mean: IAutoMovieVector3 = scale(lowest.reduce(add), 1 / lowest.length);
  if (disc === null) return mean;
  const across: IAutoMovieVector3 = addScaled(
    normal,
    disc.axis,
    -dot(normal, disc.axis),
  );
  const lean: number = length(across);
  return lean <= LEVEL ? mean : addScaled(mean, across, -disc.radius / lean);
}

/** Share of the size of a surface within which several points count as equally low. */
const LEVEL: number = 1e-12;
