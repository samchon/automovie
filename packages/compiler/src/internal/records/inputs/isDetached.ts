import { isArrayBuffer } from "./isArrayBuffer";

/** Whether the bytes of a buffer were given away, whatever the buffer says of itself. */
export function isDetached(buffer: ArrayBufferLike): boolean {
  if (!isArrayBuffer(buffer)) return false;
  if (DETACHED !== undefined) return DETACHED.call(buffer);
  try {
    new Uint8Array(buffer, 0, 0);
    return false;
  } catch {
    return true;
  }
}

const DETACHED: (() => boolean) | undefined =
  Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, "detached")?.get;
