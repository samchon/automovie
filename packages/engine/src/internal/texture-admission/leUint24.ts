/**
 * Combine three little-endian bytes for extended WebP canvas fields.
 *
 * One fixed-width reader supports both canvas edges.
 *
 * Available prefix bytes are a caller premise rather than silently padded
 * input.
 *
 * The result is an unsigned24-bit header quantity before the caller adds one.
 *
 * Three reads take constant work without collection allocation.
 *
 * Extended WebP width/height share this byte-order operation.
 *
 * Only a scalar escapes and source bytes remain borrowed.
 */
export function leUint24(bytes: Uint8Array, offset: number): number {
  return (
    bytes[offset]! | (bytes[offset + 1]! << 8) | (bytes[offset + 2]! << 16)
  );
}
