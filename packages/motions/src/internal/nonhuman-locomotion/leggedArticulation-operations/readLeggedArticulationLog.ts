import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The rotation vector of a unit quaternion, radians, the short way round. */
export function readLeggedArticulationLog(
  q: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  const sign: number = q.w < 0 ? -1 : 1;
  const x: number = sign * q.x;
  const y: number = sign * q.y;
  const z: number = sign * q.z;
  const sine: number = Math.hypot(x, y, z);
  if (sine === 0) return { x: 0, y: 0, z: 0 };
  const scale: number = (2 * Math.atan2(sine, sign * q.w)) / sine;
  return { x: x * scale, y: y * scale, z: z * scale };
}
