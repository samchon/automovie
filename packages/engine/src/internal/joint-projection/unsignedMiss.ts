import type { IAutoMovieQuaternion } from "@automovie/interface";

/*
 * One minus the absolute normalized dot with the target.
 */
export function unsignedMiss(
  x: number,
  y: number,
  z: number,
  w: number,
  _raw: IAutoMovieQuaternion,
  local: IAutoMovieQuaternion,
): number {
  return 1 - Math.abs(x * local.x + y * local.y + z * local.z + w * local.w);
}
