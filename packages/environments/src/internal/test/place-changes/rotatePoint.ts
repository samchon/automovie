import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

/** Turn a point about the origin by a unit quaternion. */
export function rotatePoint(
  { x, y, z, w }: IAutoMovieQuaternion,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  // p + 2w(q x p) + 2q x (q x p)
  const a: number = 2 * (y * point.z - z * point.y);
  const b: number = 2 * (z * point.x - x * point.z);
  const c: number = 2 * (x * point.y - y * point.x);
  return {
    x: point.x + w * a + y * c - z * b,
    y: point.y + w * b + z * a - x * c,
    z: point.z + w * c + x * b - y * a,
  };
}
