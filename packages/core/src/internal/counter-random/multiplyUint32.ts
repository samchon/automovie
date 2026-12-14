/**
 * The high and low 32-bit words of an exact 32 x 32 -> 64 unsigned product, by
 * 16-bit limbs so no partial sum exceeds 2^53.
 */
export function multiplyUint32(a: number, b: number): [number, number] {
  const al: number = a & 0xffff;
  const ah: number = a >>> 16;
  const bl: number = b & 0xffff;
  const bh: number = b >>> 16;
  const low: number = al * bl;
  const cross1: number = ah * bl;
  const cross2: number = al * bh;
  const carry: number = (low >>> 16) + (cross1 & 0xffff) + (cross2 & 0xffff);
  const high: number =
    (ah * bh + (cross1 >>> 16) + (cross2 >>> 16) + (carry >>> 16)) >>> 0;
  return [high, Math.imul(a, b) >>> 0];
}
