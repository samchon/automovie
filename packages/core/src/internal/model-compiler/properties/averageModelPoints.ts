import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The mean of points by weight.
 *
 * Each weight is divided by the total before it multiplies its point, as
 * `SpatialInertia::operator+=` of Drake `a09e1934c7`
 * (`multibody/tree/spatial_inertia.cc`) combines centres of mass.
 *
 * @param total Sum of the weights, above 0.
 */
export function averageModelPoints(
  entries: readonly (readonly [point: IAutoMovieVector3, weight: number])[],
  total: number,
): IAutoMovieVector3 {
  const mean: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const [point, weight] of entries) {
    const factor: number = weight / total;
    mean.x += factor * point.x;
    mean.y += factor * point.y;
    mean.z += factor * point.z;
  }
  return mean;
}
