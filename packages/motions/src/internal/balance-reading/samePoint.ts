import type { IAutoMovieVector3 } from "@automovie/interface";

export function samePoint(
  a: IAutoMovieVector3 | undefined,
  b: IAutoMovieVector3 | undefined,
): boolean {
  return a === undefined || b === undefined
    ? a === b
    : Object.is(a.x, b.x) && Object.is(a.y, b.y) && Object.is(a.z, b.z);
}
