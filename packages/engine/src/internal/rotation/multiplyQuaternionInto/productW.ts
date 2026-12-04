import type { IAutoMovieQuaternion } from "@automovie/interface";

export function productW(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  return a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z;
}
