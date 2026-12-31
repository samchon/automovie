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
  if (points.length === 0) return [];
  const { dot, length } = AutoMovieGeometryVector3;
  const heights: Float64Array = new Float64Array(points.length);
  let least: number = Infinity;
  let size: number = 0;
  for (let index: number = 0; index < points.length; ++index) {
    const point: IAutoMovieVector3 = points[index]!;
    const height: number = dot(normal, point);
    heights[index] = height;
    least = Math.min(least, height);
    size = Math.max(size, length(point));
  }
  const threshold: number = SURFACE_LEVEL * size;
  const result: IAutoMovieVector3[] = [];
  for (let index: number = 0; index < points.length; ++index)
    if (heights[index]! - least <= threshold) result.push(points[index]!);
  return result;
}
