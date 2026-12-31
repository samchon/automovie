import type { IAutoMovieQuaternion } from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/**
 * Measure the shortest turn between two orientations, in radians.
 *
 * Neither quaternion needs unit length. One without a direction gives NaN, which
 * no tolerance admits.
 */
export function measureRotationError(
  actual: IAutoMovieQuaternion,
  expected: IAutoMovieQuaternion,
): number {
  const aScale: number = largestComponent(actual);
  const eScale: number = largestComponent(expected);
  if (
    aScale === 0 ||
    eScale === 0 ||
    aScale === Infinity ||
    eScale === Infinity
  )
    return NaN;
  const ax: number = actual.x / aScale;
  const ay: number = actual.y / aScale;
  const az: number = actual.z / aScale;
  const aw: number = actual.w / aScale;
  const ex: number = expected.x / eScale;
  const ey: number = expected.y / eScale;
  const ez: number = expected.z / eScale;
  const ew: number = expected.w / eScale;
  // The relative quaternion actual * conj(expected). Pairing the antisymmetric
  // differences before summing cancels to exactly 0 for equal, opposite and
  // scaled quaternions, and the norms cancel in atan2(|vector|, |w|).
  const rx: number = (ax * ew - aw * ex) + (az * ey - ay * ez);
  const ry: number = (ay * ew - aw * ey) + (ax * ez - az * ex);
  const rz: number = (az * ew - aw * ez) + (ay * ex - ax * ey);
  const sinHalf: number = hypotBinary64(rx, ry, rz);
  if (sinHalf === 0) return 0;
  const cosHalf: number = Math.abs(ax * ex + ay * ey + az * ez + aw * ew);
  return 2 * atan2Binary64(sinHalf, cosHalf);
}

function largestComponent(q: IAutoMovieQuaternion): number {
  return Math.max(Math.abs(q.x), Math.abs(q.y), Math.abs(q.z), Math.abs(q.w));
}
