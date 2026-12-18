import type { IAutoMovieVector2 } from "@automovie/interface";

/** The contour about the origin, as clad-body's `_perpendicular_limb_contour` picks it. */
export function nearest(contours: readonly (readonly IAutoMovieVector2[])[]): readonly IAutoMovieVector2[] {
  const distance = (points: readonly IAutoMovieVector2[]): number => Math.hypot(
    points.reduce((sum, { x }) => sum + x, 0) / points.length,
    points.reduce((sum, { y }) => sum + y, 0) / points.length);
  return contours.reduce((best, one) => distance(one) < distance(best) ? one : best);
}
