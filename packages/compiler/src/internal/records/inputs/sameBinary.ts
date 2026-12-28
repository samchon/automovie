import type { IBrands } from "./IBrands";
import { isArrayBuffer } from "./isArrayBuffer";
import { isDetached } from "./isDetached";
import { readView } from "./readView";

/**
 * Whether two buffers or views show the same, or `null` when neither value is binary.
 *
 * Views have to be of one type. Floats count by their value, so -0 differs from 0 and any two
 * NaN are the same. Bytes that were given away are the same as nothing.
 */
export function sameBinary(
  a: object,
  b: object,
  brands?: IBrands,
): boolean | null {
  if (ArrayBuffer.isView(a) || ArrayBuffer.isView(b)) {
    if (!ArrayBuffer.isView(a) || !ArrayBuffer.isView(b)) return false;
    try {
      const [one, two] = [readView(a), readView(b)];
      if (
        one.brand !== two.brand ||
        one.byteLength !== two.byteLength ||
        isDetached(one.buffer) ||
        isDetached(two.buffer)
      )
        return false;
      switch (one.brand) {
        case "Float64Array":
          return sameNumbers(
            new Float64Array(one.buffer, one.byteOffset, one.byteLength >>> 3),
            new Float64Array(two.buffer, two.byteOffset, two.byteLength >>> 3),
          );
        case "Float32Array":
          return sameNumbers(
            new Float32Array(one.buffer, one.byteOffset, one.byteLength >>> 2),
            new Float32Array(two.buffer, two.byteOffset, two.byteLength >>> 2),
          );
        case "Float16Array":
          return sameFloat16(
            new DataView(one.buffer, one.byteOffset, one.byteLength),
            new DataView(two.buffer, two.byteOffset, two.byteLength),
          );
        default:
          return sameNumbers(
            new Uint8Array(one.buffer, one.byteOffset, one.byteLength),
            new Uint8Array(two.buffer, two.byteOffset, two.byteLength),
          );
      }
    } catch {
      // The buffer of a `DataView` was given away.
      return false;
    }
  }
  const isBuffer: boolean = isArrayBuffer(a, brands);
  if (isBuffer !== isArrayBuffer(b, brands)) return false;
  if (!isBuffer) return null;
  const [one, two] = [a as ArrayBuffer, b as ArrayBuffer];
  return !isDetached(one) &&
    !isDetached(two) &&
    sameNumbers(new Uint8Array(one), new Uint8Array(two));
}

function sameNumbers(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i)
    if (!Object.is(a[i], b[i])) return false;
  return true;
}

/** Compare by bits, because not every runtime can read a half float, with any NaN as one, as `PLAIN_BUFFERS` has it. */
function sameFloat16(a: DataView, b: DataView): boolean {
  for (let at: number = 0; at < a.byteLength; at += 2) {
    const [one, two] = [a.getUint16(at, true), b.getUint16(at, true)];
    if (one !== two && ((one &
      0x7fff) <= 0x7c00 ||
      (two &
      0x7fff) <= 0x7c00))
      return false;
  }
  return true;
}
