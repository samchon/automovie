import { IAutoMovieVector3 } from "@automovie/interface";

const HULL_SIDE_TOLERANCE: number = 1e-9;

function prepareHullSide(
  o: IAutoMovieVector3,
  a: IAutoMovieVector3,
): (b: IAutoMovieVector3) => number {
  const dx: number = a.x - o.x;
  const dz: number = a.z - o.z;
  return (b: IAutoMovieVector3): number =>
    dx * (b.z - o.z) - dz * (b.x - o.x);
}

/**
 * Prepare whether a point is inside (or on the boundary of) a
 * counter-clockwise hull. Always `false` for a degenerate hull of fewer than
 * three vertices (a point or a segment cannot enclose area).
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
        !(side(point) < -HULL_SIDE_TOLERANCE),
    );
}
