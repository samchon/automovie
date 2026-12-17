import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * The angle between two rotations, degrees.
 */
export function humanTravelLeafHoldsLostAngle(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): number {
  const dot: number = Math.min(
    1,
    Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w),
  );
  return (2 * Math.acos(dot) * 180) / Math.PI;
}
