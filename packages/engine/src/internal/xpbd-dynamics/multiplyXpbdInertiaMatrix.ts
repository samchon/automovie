import type { IAutoMovieVector3 } from "@automovie/interface";


/** Apply the row-major inertia matrix to a world vector. */
export function multiplyXpbdInertiaMatrix(
  m: readonly number[],
  v: IAutoMovieVector3,
): IAutoMovieVector3 {
  return {
    x: m[0]! * v.x + m[1]! * v.y + m[2]! * v.z,
    y: m[3]! * v.x + m[4]! * v.y + m[5]! * v.z,
    z: m[6]! * v.x + m[7]! * v.y + m[8]! * v.z,
  };
}
