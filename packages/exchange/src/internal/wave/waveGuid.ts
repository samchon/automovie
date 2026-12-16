import { hexBytes } from "./hexBytes";

/**
 * Canonical GUID text: the first three fields are little-endian in the file,
 * the last two are byte strings.
 */
export function waveGuid(bytes: Uint8Array): string {
  return `${hexBytes(bytes, 3, -1)}-${hexBytes(bytes, 5, 3)}-${hexBytes(bytes, 7, 5)}-${hexBytes(bytes, 8, 10)}-${hexBytes(bytes, 10, 16)}`;
}
