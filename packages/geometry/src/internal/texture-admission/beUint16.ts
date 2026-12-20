/**
 * Combine two big-endian bytes for JPEG lengths and dimensions.
 *
 * One endian owner serves marker traversal and SOF extraction.
 *
 * Callers establish the two-byte bounds before reading.
 *
 * The offset and unsigned16-bit result semantics are stated.
 *
 * Two reads and fixed arithmetic take constant work.
 *
 * JPEG segment/dimension reads share this operation.
 *
 * The borrowed buffer is not retained and only a scalar escapes.
 */
export function beUint16(bytes: Uint8Array, offset: number): number {
  return (bytes[offset]! << 8) | bytes[offset + 1]!;
}
