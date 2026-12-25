/**
 * Write the matrix of a unit quaternion by rows, so that a reader of many points makes nothing
 * per reading.
 *
 * @param out Nine numbers. Its rows give the coordinates of a turned vector.
 */
export function writeRotationMatrix(
  out: Float64Array,
  x: number,
  y: number,
  z: number,
  w: number,
): void {
  const xx: number = 2 * x * x;
  const yy: number = 2 * y * y;
  const zz: number = 2 * z * z;
  const xy: number = 2 * x * y;
  const xz: number = 2 * x * z;
  const yz: number = 2 * y * z;
  const wx: number = 2 * w * x;
  const wy: number = 2 * w * y;
  const wz: number = 2 * w * z;
  out[0] = 1 - yy - zz;
  out[1] = xy - wz;
  out[2] = xz + wy;
  out[3] = xy + wz;
  out[4] = 1 - xx - zz;
  out[5] = yz - wx;
  out[6] = xz - wy;
  out[7] = yz + wx;
  out[8] = 1 - xx - yy;
}
