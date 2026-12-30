/**
 * Write the rotation by rows and the translation that carry the second of two placed frames into
 * the first.
 *
 * @param placed Place and unit quaternion of the first frame, then those of the second.
 */
export function relatePlaced(
  placed: Float64Array,
  out: Float64Array,
  errors?: readonly [Float64Array, Float64Array],
): void {
  const ax: number = -placed[3]!, ay: number = -placed[4]!, az: number = -placed[5]!, aw: number = placed[6]!;
  const bx: number = placed[10]!, by: number = placed[11]!, bz: number = placed[12]!, bw: number = placed[13]!;
  const x: number = aw * bx + ax * bw + ay * bz - az * by;
  const y: number = aw * by - ax * bz + ay * bw + az * bx;
  const z: number = aw * bz + ax * by - ay * bx + az * bw;
  const w: number = aw * bw - ax * bx - ay * by - az * bz;
  out[0] = 1 - 2 * (y * y + z * z);
  out[1] = 2 * (x * y - w * z);
  out[2] = 2 * (x * z + w * y);
  out[3] = 2 * (x * y + w * z);
  out[4] = 1 - 2 * (x * x + z * z);
  out[5] = 2 * (y * z - w * x);
  out[6] = 2 * (x * z - w * y);
  out[7] = 2 * (y * z + w * x);
  out[8] = 1 - 2 * (x * x + y * y);
  // Subtract the large common origin before adding the low components.
  const px = placed[7]! - placed[0]! + (errors ? errors[1][0]! - errors[0][0]! : 0);
  const py = placed[8]! - placed[1]! + (errors ? errors[1][1]! - errors[0][1]! : 0);
  const pz = placed[9]! - placed[2]! + (errors ? errors[1][2]! - errors[0][2]! : 0);
  const hx: number = 2 *
    (ay * pz -
    az * py), hy: number = 2 *
    (az * px -
    ax * pz), hz: number = 2 *
    (ax * py -
    ay * px);
  out[9] = px + aw * hx + ay * hz - az * hy;
  out[10] = py + aw * hy + az * hx - ax * hz;
  out[11] = pz + aw * hz + ax * hy - ay * hx;
}
