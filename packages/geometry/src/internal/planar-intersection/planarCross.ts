import type { IAutoMovieVector2 } from "@automovie/interface";

export function planarCross(
  origin: IAutoMovieVector2,
  from: IAutoMovieVector2,
  to: IAutoMovieVector2,
): number {
  return (
    (from.x - origin.x) * (to.y - origin.y) -
    (from.y - origin.y) * (to.x - origin.x)
  );
}
