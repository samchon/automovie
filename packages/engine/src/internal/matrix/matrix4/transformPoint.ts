import { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Map a point through a column-major affine transform.
 *
 * Apply its three basis columns and translation. Supply a point in the source
 * frame and an affine matrix. The result is a fresh point in the destination
 * frame.
 */
export function transformPoint(
  m: readonly number[],
  p: IAutoMovieVector3,
): IAutoMovieVector3 {
  return {
    x: m[0]! * p.x + m[4]! * p.y + m[8]! * p.z + m[12]!,
    y: m[1]! * p.x + m[5]! * p.y + m[9]! * p.z + m[13]!,
    z: m[2]! * p.x + m[6]! * p.y + m[10]! * p.z + m[14]!,
  };
}
