import { hexBytes } from "./hexBytes";

/** Format the leading bytes of an unexpected container for diagnostics. */
export function leadingHex(bytes: Uint8Array): string {
  return `0x${hexBytes(bytes, 0, 4)}`;
}
