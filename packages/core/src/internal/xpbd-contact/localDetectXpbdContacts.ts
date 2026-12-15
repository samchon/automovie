import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { powBinary64 } from "../binary64/binary64Operations";
import { inverse as inverseQuaternion } from "../rotation/quaternion/inverse";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";

const EXTREME_LOW: number = powBinary64(2, -511);
const EXTREME_HIGH: number = powBinary64(2, 511);

/**
 * A world witness as a body-frame offset from the centre.
 */
export function localDetectXpbdContacts(
  body: AutoMovieCoreXpbdBody,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  const o: IAutoMovieQuaternion = body.orientation;
  const ox: number = -o.x;
  const oy: number = -o.y;
  const oz: number = -o.z;
  const ow: number = o.w;
  const largest: number = Math.max(
    Math.abs(ox),
    Math.abs(oy),
    Math.abs(oz),
    Math.abs(ow),
  );
  if (largest >= EXTREME_LOW && largest <= EXTREME_HIGH) {
    const inv: number = 1 / Math.sqrt(ox * ox + oy * oy + oz * oz + ow * ow);
    const qx: number = ox * inv;
    const qy: number = oy * inv;
    const qz: number = oz * inv;
    const qw: number = ow * inv;
    const vx: number = point.x - body.center.x;
    const vy: number = point.y - body.center.y;
    const vz: number = point.z - body.center.z;
    const tx: number = 2 * (qy * vz - qz * vy);
    const ty: number = 2 * (qz * vx - qx * vz);
    const tz: number = 2 * (qx * vy - qy * vx);
    const x: number = vx + qw * tx + (qy * tz - qz * ty);
    const y: number = vy + qw * ty + (qz * tx - qx * tz);
    const z: number = vz + qw * tz + (qx * ty - qy * tx);
    if (x - x === 0 && y - y === 0 && z - z === 0) return { x, y, z };
  }
  return rotateVectorQuaternion(
    inverseQuaternion(o),
    subtractVector3(point, body.center),
  );
}
