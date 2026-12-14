import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Read the shortest rotation vector in radians, either quaternion sign. */
export function rotationVectorLog(
  rotation: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  const norm: number = Math.hypot(rotation.x, rotation.y, rotation.z);
  const sign: number = rotation.w < 0 ? -1 : 1;
  const scale: number =
    norm > 1e-12
      ? (2 * Math.atan2(norm, Math.abs(rotation.w)) * sign) / norm
      : 2 * sign;
  return {
    x: rotation.x * scale,
    y: rotation.y * scale,
    z: rotation.z * scale,
  };
}
