/**
 * Convert a bounded byte range to character codes for container header
 * comparison.
 *
 * A local loop avoids whole-buffer decoding for short magic/size headers.
 *
 * Offsets/counts are caller-owned admitted prefix bounds, not a generic file
 * parser.
 *
 * It returns fresh text from the requested byte interval.
 *
 * Requested count drives linear character construction/storage.
 *
 * PNG/WebP/HDR readers reuse the same header conversion.
 *
 * Only the returned string survives; source bytes remain borrowed.
 */
export function ascii(
  bytes: Uint8Array,
  offset: number,
  length: number,
): string {
  return String.fromCharCode(...bytes.subarray(offset, offset + length));
}
