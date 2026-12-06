import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { add as addVector3 } from "../vectors/vector3/add";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";

/**
 * Where a body-frame offset was at the start of the step.
 */
export function previousSolveXpbdContactPositions(
  body: AutoMovieEngineXpbdBody,
  offset: IAutoMovieVector3,
): IAutoMovieVector3 {
  const q: IAutoMovieQuaternion = body.previousOrientation;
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
  const rx: number = vx + qw * tx + (qy * tz - qz * ty);
  const ry: number = vy + qw * ty + (qz * tx - qx * tz);
  const rz: number = vz + qw * tz + (qx * ty - qy * tx);
  if (rx - rx === 0 && ry - ry === 0 && rz - rz === 0)
    return {
      x: body.previousCenter.x + rx,
      y: body.previousCenter.y + ry,
      z: body.previousCenter.z + rz,
    };
  return addVector3(
    body.previousCenter,
    rotateVectorQuaternion(q, offset),
  );
}
