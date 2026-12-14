import type { IAutoMovieDrawingPoint } from "@automovie/interface";

/*
 * Order two page points by x, then y.
 */
export function compareDrawingPoints(
  left: IAutoMovieDrawingPoint,
  right: IAutoMovieDrawingPoint,
): number {
  return left.x - right.x || left.y - right.y;
}
