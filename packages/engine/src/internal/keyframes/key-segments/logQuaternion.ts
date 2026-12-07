import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { create } from "../../vectors/vector3/create";

/** The rotation vector of a unit quaternion, on the short arc. */
export function logQuaternion(q: IAutoMovieQuaternion): IAutoMovieVector3 {
  const length: number = Math.hypot(q.x, q.y, q.z);
  if (length === 0) return create();
  const sign: number = q.w < 0 ? -1 : 1;
  const angle: number = sign * 2 * Math.atan2(length, Math.abs(q.w));
  return {
    x: (q.x / length) * angle,
    y: (q.y / length) * angle,
    z: (q.z / length) * angle,
  };
}
