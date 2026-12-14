import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations";
import { normalize as normalizeQuaternion } from "../rotation/quaternion/normalize";

const EXTREME_LOW: number = powBinary64(2, -511);
const EXTREME_HIGH: number = powBinary64(2, 511);

/** Advance and normalize the quaternion using half the world rotation vector. */
export function advanceXpbdOrientation(
  q: IAutoMovieQuaternion,
  halfAngle: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const ax: number = halfAngle.x;
  const ay: number = halfAngle.y;
  const az: number = halfAngle.z;
  const bx: number = q.x;
  const by: number = q.y;
  const bz: number = q.z;
  const bw: number = q.w;
  // Exact multiply({ x: ax, y: ay, z: az, w: 0 }, q) + q
  const nx: number = bx + (0 * bx + ax * bw + ay * bz - az * by);
  const ny: number = by + (0 * by - ax * bz + ay * bw + az * bx);
  const nz: number = bz + (0 * bz + ax * by - ay * bx + az * bw);
  const nw: number = bw + (0 * bw - ax * bx - ay * by - az * bz);
  const largest: number = Math.max(
    Math.abs(nx),
    Math.abs(ny),
    Math.abs(nz),
    Math.abs(nw),
  );
  if (largest >= EXTREME_LOW && largest <= EXTREME_HIGH) {
    const inv: number = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz + nw * nw);
    return {
      x: nx * inv,
      y: ny * inv,
      z: nz * inv,
      w: nw * inv,
    };
  }
  return normalizeQuaternion({ x: nx, y: ny, z: nz, w: nw });
}
