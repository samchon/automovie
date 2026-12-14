import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The rotation vector (axis times angle in radians) of a unit quaternion,
 * taking the shorter of the two equivalent rotations.
 * @param q A unit quaternion.
 * @returns Its rotation vector.
 */
export function samplePoseVelocityRotationVector(
  q: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  const sign: number = q.w < 0 ? -1 : 1;
  const w: number = Math.min(1, sign * q.w);
  const sine: number = Math.hypot(q.x, q.y, q.z);
  if (sine < 1e-12)
    return { x: 2 * sign * q.x, y: 2 * sign * q.y, z: 2 * sign * q.z };
  const angle: number = 2 * Math.atan2(sine, w);
  const k: number = (sign * angle) / sine;
  return { x: q.x * k, y: q.y * k, z: q.z * k };
}
