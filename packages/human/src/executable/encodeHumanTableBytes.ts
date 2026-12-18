/** Encode a source table's array as base64 of its little-endian bytes. */
export function encodeHumanTableBytes(
  data: Float32Array | Uint8Array | Uint16Array | Uint32Array,
): string {
  return Buffer.from(data.buffer, data.byteOffset, data.byteLength).toString(
    "base64",
  );
}
