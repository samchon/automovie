import type { IAutoMovieQuaternion } from "@automovie/interface";

export function sameInputsQuaternion(
  p: IAutoMovieQuaternion,
  q: IAutoMovieQuaternion,
): boolean {
  return (
    Object.is(p.x, q.x) &&
      Object.is(p.y, q.y) &&
      Object.is(p.z, q.z) &&
      Object.is(p.w, q.w)
  );
}
