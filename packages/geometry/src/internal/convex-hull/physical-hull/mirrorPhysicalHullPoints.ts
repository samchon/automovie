import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Produce fresh points reflected in X, the isometry M=diag(-1,1,1).
 *
 * @param points Shape-local points, metres.
 * @returns The reflected points, owned by the caller.
 */
export function mirrorPhysicalHullPoints(
  points: readonly IAutoMovieVector3[],
): IAutoMovieVector3[] {
  const reflected: IAutoMovieVector3[] = points.map(
    (point: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: -point.x,
      y: point.y,
      z: point.z,
    }),
  );
  return reflected;
}
