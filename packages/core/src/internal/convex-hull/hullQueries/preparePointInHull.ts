import type { IAutoMovieVector3 } from "@automovie/interface";

import { HULL_SIDE_TOLERANCE } from "./HULL_SIDE_TOLERANCE";
import { prepareHullSide } from "./prepareHullSide";

/**
 * Prepare a test of a point inside or on a counter-clockwise XZ hull.
 *
 * Always `false` for a hull of fewer than three vertices.
 */
export function preparePointInHull(
  hull: readonly IAutoMovieVector3[],
): (point: IAutoMovieVector3) => boolean {
  if (hull.length < 3) return (): boolean => false;
  const sides: ((point: IAutoMovieVector3) => number)[] = hull.map(
    (
      corner: IAutoMovieVector3,
      i: number,
    ): ((point: IAutoMovieVector3) => number) =>
      prepareHullSide(corner, hull[(i + 1) % hull.length]!),
  );
  return (point: IAutoMovieVector3): boolean =>
    sides.every(
      (side: (point: IAutoMovieVector3) => number): boolean =>
        side(point) >= -HULL_SIDE_TOLERANCE,
    );
}
