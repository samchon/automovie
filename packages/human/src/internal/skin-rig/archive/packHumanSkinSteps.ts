import { deflateSync } from "fflate/browser";

/**
 * Pack the offsets of a movement shape as whole steps.
 *
 * Neighbouring vertices of a shape move nearly alike, so each axis keeps the
 * difference from the vertex before, folded to an unsigned 24-bit number whose
 * byte planes hold long runs. A rigid shape keeps one difference per axis.
 *
 * @param steps Steps per unit.
 * @returns `null` when a value lies between two steps or the record is not
 *   smaller, and the caller keeps another encoding.
 */
export function packHumanSkinSteps(
  field: ArrayLike<number | null>,
  steps: number,
): Uint8Array | null {
  const count: number = field.length;
  if (count < 1024 || count % 3 !== 0) return null;
  const planes: Uint8Array = new Uint8Array(3 * count);
  const middle: number = count;
  const high: number = 2 * count;
  let o: number = 0;
  for (let axis: number = 0; axis < 3; ++axis) {
    let previous: number = 0;
    for (let i: number = axis; i < count; i += 3, ++o) {
      const value: number = field[i]!;
      // A negative zero becomes zero here and fails the comparison below.
      const whole: number = Math.round(value * steps) + 0;
      if (
        !(whole >= -0x800000 && whole <= 0x7fffff) ||
        !Object.is(Math.fround(whole / steps), value)
      )
        return null;
      // Differences wrap at 24 bits, and the sign goes to the lowest bit.
      const difference: number = ((whole - previous) << 8) >> 8;
      const folded: number = (difference << 1) ^ (difference >> 31);
      planes[o] = folded & 0xff;
      planes[middle + o] = (folded >>> 8) & 0xff;
      planes[high + o] = (folded >>> 16) & 0xff;
      previous = whole;
    }
  }
  const packed: Uint8Array = deflateSync(planes, { level: 1 });
  return packed.length + 64 < 2 * count ? packed : null;
}
