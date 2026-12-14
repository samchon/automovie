import type { IAutoMoviePlanarPoint } from "@automovie/interface";

/*
 * Whether `point` lies in or on the counter-clockwise triangle `abc`.
 */
export function inTriangle(
  point: IAutoMoviePlanarPoint,
  a: IAutoMoviePlanarPoint,
  b: IAutoMoviePlanarPoint,
  c: IAutoMoviePlanarPoint,
): boolean {
  function side(
    from: IAutoMoviePlanarPoint,
    to: IAutoMoviePlanarPoint,
  ): number {
    return (
      (to.x - from.x) * (point.y - from.y) -
      (to.y - from.y) * (point.x - from.x)
    );
  }
  return side(a, b) >= 0 && side(b, c) >= 0 && side(c, a) >= 0;
}
