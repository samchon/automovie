import type {
  AutoMovieVector3Tuple,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * Convert a right-handed orthonormal column basis `[x, y, z]` into a unit
 * quaternion by Shepperd's method.
 */
export function segmentFrameToQuaternion(
  axes: readonly [
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
  ],
): IAutoMovieQuaternion {
  const m00: number = axes[0][0];
  const m10: number = axes[0][1];
  const m20: number = axes[0][2];
  const m01: number = axes[1][0];
  const m11: number = axes[1][1];
  const m21: number = axes[1][2];
  const m02: number = axes[2][0];
  const m12: number = axes[2][1];
  const m22: number = axes[2][2];

  const trace: number = m00 + m11 + m22;
  let x: number;
  let y: number;
  let z: number;
  let w: number;
  if (trace > 0) {
    const s: number = 0.5 / Math.sqrt(trace + 1);
    w = 0.25 / s;
    x = (m21 - m12) * s;
    y = (m02 - m20) * s;
    z = (m10 - m01) * s;
  } else if (m00 > m11 && m00 > m22) {
    const s: number = 2 * Math.sqrt(1 + m00 - m11 - m22);
    w = (m21 - m12) / s;
    x = 0.25 * s;
    y = (m01 + m10) / s;
    z = (m02 + m20) / s;
  } else if (m11 > m22) {
    const s: number = 2 * Math.sqrt(1 + m11 - m00 - m22);
    w = (m02 - m20) / s;
    x = (m01 + m10) / s;
    y = 0.25 * s;
    z = (m12 + m21) / s;
  } else {
    const s: number = 2 * Math.sqrt(1 + m22 - m00 - m11);
    w = (m10 - m01) / s;
    x = (m02 + m20) / s;
    y = (m12 + m21) / s;
    z = 0.25 * s;
  }
  const len: number = Math.hypot(x, y, z, w);
  const sign: number = w < 0 ? -1 : 1;
  return {
    x: (x * sign) / len,
    y: (y * sign) / len,
    z: (z * sign) / len,
    w: (w * sign) / len,
  };
}
