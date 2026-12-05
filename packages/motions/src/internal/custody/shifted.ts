import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A point moved by an offset.
 */
export function shifted(
  point: IAutoMovieVector3,
  shift: IAutoMovieVector3,
): IAutoMovieVector3 {
  return { x: point.x + shift.x, y: point.y + shift.y, z: point.z + shift.z };
}
