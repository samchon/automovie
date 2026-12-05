import type { IAutoMovieQuaternion } from "@automovie/interface";

export function sameRotation(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): boolean {
  return a.x === b.x && a.y === b.y && a.z === b.z && a.w === b.w;
}
