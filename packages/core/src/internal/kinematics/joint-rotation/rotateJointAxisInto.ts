import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Rotate an axis by `q` into three cells from `offset`.
 *
 * Uses `readRotatedVector`'s expressions.
 */
export function rotateJointAxisInto(
  q: IAutoMovieQuaternion,
  v: IAutoMovieVector3,
  columns: Float64Array,
  offset: number,
): void {
  const tx: number = 2 * (q.y * v.z - q.z * v.y);
  const ty: number = 2 * (q.z * v.x - q.x * v.z);
  const tz: number = 2 * (q.x * v.y - q.y * v.x);
  columns[offset] = v.x + q.w * tx + (q.y * tz - q.z * ty);
  columns[offset + 1] = v.y + q.w * ty + (q.z * tx - q.x * tz);
  columns[offset + 2] = v.z + q.w * tz + (q.x * ty - q.y * tx);
}
