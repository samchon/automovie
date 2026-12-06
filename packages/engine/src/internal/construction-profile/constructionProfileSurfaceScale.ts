import type { AutoMovieVector2Tuple } from "@automovie/interface";

/*
 * Actual affine clock scaling applies only to the corresponding derivative
 * order.
 */
export function constructionProfileSurfaceScale(
  value: AutoMovieVector2Tuple,
  factor: number,
): AutoMovieVector2Tuple {
  return [factor * value[0], factor * value[1]];
}
