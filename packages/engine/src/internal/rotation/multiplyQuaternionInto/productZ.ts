import type { IAutoMovieQuaternion } from "@automovie/interface";

export function productZ(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  return a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w;
}
