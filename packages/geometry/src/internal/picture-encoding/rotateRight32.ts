/**
 * Rotate a 32-bit word right.
 */
export function rotateRight32(value: number, bits: number): number {
  return (value >>> bits) | (value << (32 - bits));
}
