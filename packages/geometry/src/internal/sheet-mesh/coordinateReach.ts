import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Largest absolute coordinate of some points in space. Coordinates in the plane of a sheet can be
 * small sums of large terms, so they do not show the rounding they carry.
 */
export function coordinateReach(points: readonly IAutoMovieVector3[]): number {
  return points.reduce(
    (reach: number, { x, y, z }: IAutoMovieVector3): number =>
      Math.max(reach, Math.abs(x), Math.abs(y), Math.abs(z)),
    0,
  );
}
