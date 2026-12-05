import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { readRotatedVector } from "../readRotatedVector";

/** Read only the Y coordinate of a vector rotated by a unit quaternion. */
export function rotateVectorY(
  q: IAutoMovieQuaternion,
  v: IAutoMovieVector3,
): number {
  const tx: number = 2 * (q.y * v.z - q.z * v.y);
  const ty: number = 2 * (q.z * v.x - q.x * v.z);
  const tz: number = 2 * (q.x * v.y - q.y * v.x);
  const y: number = v.y + q.w * ty + (q.z * tx - q.x * tz);
  return Math.abs(y) < Infinity
    ? y
    : readRotatedVector(q, v, rotatedY, undefined);
}

/**
 * Read only Y after recovering an overflowing rotation.
 */
function rotatedY(_x: number, y: number): number {
  return y;
}
