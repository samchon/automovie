/**
 * Combine four big-endian bytes into an unsigned numeric header field.
 *
 * Byte-order arithmetic is shared by PNG dimension reads.
 *
 * The caller must establish four available bytes; missing input is not
 * repaired.
 *
 * Offset identifies the first byte and output represents an unsigned32-bit
 * quantity.
 *
 * Four reads and fixed arithmetic take constant work.
 *
 * PNG width/height share this decoder without retaining offsets/results.
 *
 * Only a scalar returns, with no buffer or parser state retained.
 */
export function beUint32(bytes: Uint8Array, offset: number): number {
  return (
    bytes[offset]! * 0x1000000 +
    (bytes[offset + 1]! << 16) +
    (bytes[offset + 2]! << 8) +
    bytes[offset + 3]!
  );
}
