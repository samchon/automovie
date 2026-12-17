import type { ITrueTypeBytes } from "./ITrueTypeBytes";

/**
 * Borrow font bytes for the life of one decode.
 */
export function openTrueTypeBytes(
  bytes: Uint8Array,
  name: string = "font",
): ITrueTypeBytes {
  return {
    bytes,
    view: new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
    name,
  };
}
