/**
 * Combine two little-endian bytes for WebP dimension fields.
 *
 * The endian rule is separate from variant bit masks.
 *
 * The caller admits available bytes before this unchecked reader.
 *
 * The offset and unsigned16-bit result are explicit.
 *
 * Two reads and fixed arithmetic take constant work.
 *
 * The lossy prefix uses the same operation for both dimensions.
 *
 * Only the numeric result escapes; no buffer state remains.
 */
export function leUint16(bytes: Uint8Array, offset: number): number {
  return bytes[offset]! | (bytes[offset + 1]! << 8);
}
