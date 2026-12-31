import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurfacePoints } from "./ISurfacePoints";
import { SURFACE_LEVEL } from "./SURFACE_LEVEL";

/**
 * List the points of a surface that are lowest along a normal, all that are equally low.
 *
 * @param normal Unit direction upward, in the axes of the points.
 */
export function lowestPoints(
  { points }: Pick<ISurfacePoints, "points">,
  normal: IAutoMovieVector3,
): readonly IAutoMovieVector3[] {
  const { dot, length } = AutoMovieGeometryVector3;
  const heights: readonly number[] = points.map(
    (point: IAutoMovieVector3): number => dot(normal, point),
  );
  const least: number = Math.min(...heights);
  const size: number = Math.max(...points.map(length));
  return points.filter(
    (_, index: number): boolean => heights[index]! - least <= SURFACE_LEVEL * size,
  );
}
