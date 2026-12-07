import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The rotation vector of `conj(a) b`: the axis scaled by the angle.
 * Parameter a: The rotation measured from.
 * Parameter b: The rotation measured to.
 * Returns: Degrees along the axis.
 */
export function rotationVector(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  let q: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(a),
    b,
  );
  if (q.w < 0) q = { x: -q.x, y: -q.y, z: -q.z, w: -q.w };
  const s: number = Math.hypot(q.x, q.y, q.z);
  if (s < 1e-12) return { x: 0, y: 0, z: 0 };
  const theta: number = (2 * Math.atan2(s, q.w) * 180) / Math.PI;
  return { x: (q.x / s) * theta, y: (q.y / s) * theta, z: (q.z / s) * theta };
}
