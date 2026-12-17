import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The unit quaternion of a rotation vector, radians. */
export function readLeggedArticulationExp(
  v: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const angle: number = Math.hypot(v.x, v.y, v.z);
  if (angle === 0) return { x: 0, y: 0, z: 0, w: 1 };
  const scale: number = Math.sin(angle / 2) / angle;
  return {
    x: v.x * scale,
    y: v.y * scale,
    z: v.z * scale,
    w: Math.cos(angle / 2),
  };
}
