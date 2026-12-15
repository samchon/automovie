import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";

/** Transform a body-frame offset from the centre into a world arm. */
export function readXpbdWorldArm(
  body: AutoMovieCoreXpbdBody,
  offset: IAutoMovieVector3,
): IAutoMovieVector3 {
  const q: IAutoMovieQuaternion = body.orientation;
  const qx: number = q.x;
  const qy: number = q.y;
  const qz: number = q.z;
  const qw: number = q.w;
  const vx: number = offset.x;
  const vy: number = offset.y;
  const vz: number = offset.z;
  const tx: number = 2 * (qy * vz - qz * vy);
  const ty: number = 2 * (qz * vx - qx * vz);
  const tz: number = 2 * (qx * vy - qy * vx);
  const x: number = vx + qw * tx + (qy * tz - qz * ty);
  const y: number = vy + qw * ty + (qz * tx - qx * tz);
  const z: number = vz + qw * tz + (qx * ty - qy * tx);
  if (x - x === 0 && y - y === 0 && z - z === 0) return { x, y, z };
  return rotateVectorQuaternion(q, offset);
}
