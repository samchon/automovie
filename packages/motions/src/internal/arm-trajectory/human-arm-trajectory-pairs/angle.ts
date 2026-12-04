import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * The angle between two rotations.
 * Parameter a: One rotation.
 * Parameter b: The other.
 * Returns: Degrees, in [0, 180].
 */
export function angle(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): number {
  const dot: number = Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w);
  return (2 * Math.acos(Math.min(1, dot)) * 180) / Math.PI;
}
