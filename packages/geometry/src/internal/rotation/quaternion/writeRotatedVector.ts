import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Write a completed rotation into the caller's record.
 */
export function writeRotatedVector(
  x: number,
  y: number,
  z: number,
  out: IAutoMovieVector3,
): IAutoMovieVector3 {
  out.x = x;
  out.y = y;
  out.z = z;
  return out;
}
