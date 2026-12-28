/** Largest power of two representable in signed 32-bit bitwise masking (`2^30`). */
const MAX_TABLE_CAPACITY: number = 0x40000000;

/**
 * Smallest power of two at least `value` and at least `8`, bounded to `2^30`
 * so 32-bit signed bitwise masks and `Int32Array` backing tables never overflow.
 */
export function nextSignedMeshTableCapacity(value: number): number {
  if (value <= MAX_TABLE_CAPACITY) {
    let size: number = 8;
    while (size < value) size *= 2;
    return size;
  }
  throw new RangeError(
    "Signed mesh query hash table capacity exceeds the 32-bit power-of-two limit.",
  );
}
