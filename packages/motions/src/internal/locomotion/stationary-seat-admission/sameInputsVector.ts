import type { IAutoMovieVector3 } from "@automovie/interface";

export function sameInputsVector(
  p: IAutoMovieVector3,
  q: IAutoMovieVector3,
): boolean {
  return (
    Object.is(p.x, q.x) && Object.is(p.y, q.y) && Object.is(p.z, q.z)
  );
}
