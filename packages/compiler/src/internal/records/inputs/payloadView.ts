import { readView } from "./readView";

/**
 * Open a byte payload without consulting its own properties or copying it.
 * An empty typed array can also be detached or outside a resized buffer.
 * Validate its slots before treating it as a legitimate empty payload.
 */
export function payloadView(bytes: Uint8Array): Uint8Array {
  const view = readView(bytes);
  if (view.brand !== "Uint8Array")
    throw new TypeError("Expected a Uint8Array payload");
  if (view.byteLength === 0) Uint8Array.prototype.values.call(bytes);
  return new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
}
