import type { IAutoMovieVector3 } from "@automovie/interface";

/** Whether two points share their horizontal coordinates exactly. */
export function sameHorizontalPoint(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): boolean {
  return a.x === b.x && a.z === b.z;
}
