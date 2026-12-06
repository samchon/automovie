import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * List the eight corners of an axis-aligned box.
 *
 * Orders X outermost and Z innermost, from `min` to `max`.
 */
export function boxCorners(
  min: IAutoMovieVector3,
  max: IAutoMovieVector3,
): IAutoMovieVector3[] {
  const corners: IAutoMovieVector3[] = [];
  for (const x of [min.x, max.x])
    for (const y of [min.y, max.y])
      for (const z of [min.z, max.z]) corners.push({ x, y, z });
  return corners;
}
