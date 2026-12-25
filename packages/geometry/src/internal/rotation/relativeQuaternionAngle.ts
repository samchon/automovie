import type { IAutoMovieQuaternion } from "@automovie/interface";

import { atan2Binary64, hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Original Hamilton component association and stable relative-angle formula.
 * The first quaternion is given as completed scalars, the second as a record;
 * the result is the geodesic angle of their Hamilton product's scalar part.
 */
export function relativeQuaternionAngle(
  ax: number,
  ay: number,
  az: number,
  aw: number,
  b: IAutoMovieQuaternion,
): number {
  const x: number = aw * b.x + ax * b.w + ay * b.z - az * b.y;
  const y: number = aw * b.y - ax * b.z + ay * b.w + az * b.x;
  const z: number = aw * b.z + ax * b.y - ay * b.x + az * b.w;
  const w: number = aw * b.w - ax * b.x - ay * b.y - az * b.z;
  return 2 * atan2Binary64(hypotBinary64(x, y, z), Math.abs(w));
}
