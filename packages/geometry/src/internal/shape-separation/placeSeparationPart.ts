/**
 * Carry a point of a bone into the world.
 *
 * @param placed Seven numbers a bone: the world place, then the quaternion.
 * @param at First number of the bone.
 * @param local The point in the bone's frame.
 * @param out Receives three coordinates from `to`.
 */
export function placeSeparationPart(
  placed: Float64Array,
  at: number,
  local: Float64Array,
  out: Float64Array,
  to: number,
): void {
  const x: number = local[0]!, y: number = local[1]!, z: number = local[2]!;
  const qx: number = placed[at +
    3]!, qy: number = placed[at +
    4]!, qz: number = placed[at +
    5]!, qw: number = placed[at +
    6]!;
  const hx: number = 2 *
    (qy * z -
    qz * y), hy: number = 2 *
    (qz * x -
    qx * z), hz: number = 2 *
    (qx * y -
    qy * x);
  out[to] = placed[at]! + x + qw * hx + qy * hz - qz * hy;
  out[to + 1] = placed[at + 1]! + y + qw * hy + qz * hx - qx * hz;
  out[to + 2] = placed[at + 2]! + z + qw * hz + qx * hy - qy * hx;
}
