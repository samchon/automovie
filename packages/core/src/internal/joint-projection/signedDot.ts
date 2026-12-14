import type { IAutoMovieQuaternion } from "@automovie/interface";

/*
 * The signed normalized dot with the target.
 */
export function signedDot(
  x: number,
  y: number,
  z: number,
  w: number,
  _raw: IAutoMovieQuaternion,
  local: IAutoMovieQuaternion,
): number {
  return x * local.x + y * local.y + z * local.z + w * local.w;
}
