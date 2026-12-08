import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A target's bearing off a heading on the floor, from a point, degrees,
 * positive toward the performer's left.
 */
export function bearing(
  heading: number,
  from: IAutoMovieVector3,
  target: IAutoMovieVector3,
): number {
  const h: number = (heading * Math.PI) / 180;
  const dx: number = target.x - from.x;
  const dz: number = target.z - from.z;
  return (
    (Math.atan2(
      dx * Math.cos(h) - dz * Math.sin(h),
      dx * Math.sin(h) + dz * Math.cos(h),
    ) *
      180) /
    Math.PI
  );
}
