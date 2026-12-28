import type { IBrands } from "./IBrands";
import { isPlainShape } from "./isPlainShape";

/** Whether a value is an `ArrayBuffer`, also one of another realm. A shared buffer is none. */
export function isArrayBuffer(
  value: object,
  brands?: IBrands,
): value is ArrayBuffer {
  if (isPlainShape(value, brands) || ArrayBuffer.isView(value)) return false;
  try {
    BYTE_LENGTH.call(value);
    return true;
  } catch {
    return false;
  }
}

const BYTE_LENGTH: () => number =
  Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, "byteLength")!.get!;
