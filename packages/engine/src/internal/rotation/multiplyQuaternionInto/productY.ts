import type { IAutoMovieQuaternion } from "@automovie/interface";

export function productY(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  return a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x;
}
