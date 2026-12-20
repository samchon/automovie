/**
 * Write a big-endian unsigned 32-bit integer in `[0, 2^32)` at `at`.
 */
export function writeUint32BigEndian(
  bytes: Uint8Array,
  at: number,
  value: number,
): void {
  bytes[at] = (value >>> 24) & 0xff;
  bytes[at + 1] = (value >>> 16) & 0xff;
  bytes[at + 2] = (value >>> 8) & 0xff;
  bytes[at + 3] = value & 0xff;
}
