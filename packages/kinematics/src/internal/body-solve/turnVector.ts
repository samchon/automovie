import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieQuaternion as Rotation, IAutoMovieVector3 as Vector } from "@automovie/interface";

/** The world rotation vector, in radians, that turns one attitude into another the short way. */
export function turnVector(from: Rotation, to: Rotation): Vector {
  const { x, y, z, w } = Q.multiply(to, Q.inverse(from));
  const sine: number = Math.hypot(x, y, z);
  if (sine === 0) return { x: 0, y: 0, z: 0 };
  const scale: number = 2 * Math.atan2(sine, Math.abs(w)) / (w < 0 ? -sine : sine);
  return { x: x * scale, y: y * scale, z: z * scale };
}
