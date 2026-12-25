/**
 * Turn a direction by a placement.
 *
 * @param placed Seven numbers for each frame: its place, then its unit quaternion.
 * @param at First number of the frame.
 * @param way 1 out of the frame, -1 into it.
 */
export function turnPlaced(
  placed: Float64Array,
  at: number,
  way: 1 | -1,
  x: number,
  y: number,
  z: number,
  out: Float64Array,
): void {
  const qx: number = way *
    placed[at +
    3]!, qy: number = way *
    placed[at +
    4]!, qz: number = way *
    placed[at +
    5]!, qw: number = placed[at +
    6]!;
  const tx: number = 2 *
    (qy * z -
    qz * y), ty: number = 2 *
    (qz * x -
    qx * z), tz: number = 2 *
    (qx * y -
    qy * x);
  out[0] = x + qw * tx + qy * tz - qz * ty;
  out[1] = y + qw * ty + qz * tx - qx * tz;
  out[2] = z + qw * tz + qx * ty - qy * tx;
}
