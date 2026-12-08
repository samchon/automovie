import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The unit quaternion of a rotation vector. */
export function expQuaternion(v: IAutoMovieVector3): IAutoMovieQuaternion {
  const angle: number = Math.hypot(v.x, v.y, v.z);
  if (angle === 0) return { x: 0, y: 0, z: 0, w: 1 };
  const sine: number = Math.sin(angle / 2);
  return {
    x: (v.x / angle) * sine,
    y: (v.y / angle) * sine,
    z: (v.z / angle) * sine,
    w: Math.cos(angle / 2),
  };
}
