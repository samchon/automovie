import type { IBrands } from "./IBrands";
import { bufferByteLength } from "./bufferByteLength";
import { slotKind } from "./slotKind";

/** Whether a value is an `ArrayBuffer`, also one of another realm. A shared buffer is none. */
export function isArrayBuffer(
  value: object,
  brands?: IBrands,
): value is ArrayBuffer {
  if (Array.isArray(value) || ArrayBuffer.isView(value)) return false;
  if (brands) {
    if (brands.isArrayBuffer) {
      if (!brands.isArrayBuffer(value)) return false;
      return bufferByteLength(value, "ordinary") !== null;
    }
    if (!brands.isAnyArrayBuffer(value)) return false;
    return bufferByteLength(value, "ordinary") !== null;
  }
  return slotKind(value).kind === "buffer";
}
