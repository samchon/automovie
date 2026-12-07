import type { IAutoMoviePlanarPoint } from "@automovie/interface";

export function planarCross(
  origin: IAutoMoviePlanarPoint,
  from: IAutoMoviePlanarPoint,
  to: IAutoMoviePlanarPoint,
): number {
  return (
    (from.x - origin.x) * (to.y - origin.y) -
    (from.y - origin.y) * (to.x - origin.x)
  );
}
