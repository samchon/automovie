import type { IBrands } from "./IBrands";
import type { InputKinds } from "./InputKinds";
import { isArrayBuffer } from "./isArrayBuffer";
import type { measureEdit } from "./measureEdit";
import { readView } from "./readView";

/**
 * Whether a raw input shows the same bytes as a canonical buffer or view.
 *
 * Views have to be of one type. Floats count by their value, so -0 differs from 0 and any two
 * NaN are the same. Bytes that were given away are the same as nothing.
 */
export function sameBinary(
  a: object,
  b: ArrayBuffer | ArrayBufferView,
  brands: IBrands | undefined,
  known: InputKinds,
  meter?: ReturnType<typeof measureEdit>,
): boolean {
  if (ArrayBuffer.isView(b)) {
    if (!ArrayBuffer.isView(a)) return false;
    try {
      const [one, two] = [readView(a), readView(b)];
      if (one.brand !== two.brand || one.byteLength !== two.byteLength)
        return false;
      switch (one.brand) {
        case "Float64Array":
          return sameNumbers(
            new Float64Array(one.buffer, one.byteOffset, one.byteLength >>> 3),
            new Float64Array(two.buffer, two.byteOffset, two.byteLength >>> 3),
            meter,
          );
        case "Float32Array":
          return sameNumbers(
            new Float32Array(one.buffer, one.byteOffset, one.byteLength >>> 2),
            new Float32Array(two.buffer, two.byteOffset, two.byteLength >>> 2),
            meter,
          );
        case "Float16Array":
          return sameFloat16(
            new DataView(one.buffer, one.byteOffset, one.byteLength),
            new DataView(two.buffer, two.byteOffset, two.byteLength),
            meter,
          );
        default:
          return sameNumbers(
            new Uint8Array(one.buffer, one.byteOffset, one.byteLength),
            new Uint8Array(two.buffer, two.byteOffset, two.byteLength),
            meter,
          );
      }
    } catch {
      // The buffer of a `DataView` was given away.
      return false;
    }
  }
  const kind = known.get(a);
  if (kind === undefined) {
    if (!isArrayBuffer(a, brands)) return false;
    known.set(a, "buffer");
  } else if (kind !== "buffer") return false;
  try {
    // Construct both views even at length zero. Detached storage cannot supply one.
    return sameNumbers(new Uint8Array(a as ArrayBuffer), new Uint8Array(b), meter);
  } catch {
    return false;
  }
}

type Numbers = Uint8Array | Float32Array | Float64Array;

function sameNumbers(a: Numbers, b: Numbers, meter: ReturnType<typeof measureEdit> | undefined): boolean {
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i)
    if (!Object.is(a[i], b[i])) {
      meter?.debit("operations", i + 1);
      meter?.debit("traversed", 2 * (i + 1) * a.BYTES_PER_ELEMENT);
      return false;
    }
  meter?.debit("operations", a.length);
  meter?.debit("traversed", 2 * a.byteLength);
  return true;
}

/** Compare by bits, because not every runtime can read a half float, with any NaN as one, as `PLAIN_BUFFERS` has it. */
function sameFloat16(a: DataView, b: DataView, meter: ReturnType<typeof measureEdit> | undefined): boolean {
  for (let at: number = 0; at < a.byteLength; at += 2) {
    const [one, two] = [a.getUint16(at, true), b.getUint16(at, true)];
    if (one !== two && ((one &
      0x7fff) <= 0x7c00 ||
      (two &
      0x7fff) <= 0x7c00)) {
      meter?.debit("operations", at / 2 + 1);
      meter?.debit("traversed", 2 * (at + 2));
      return false;
    }
  }
  meter?.debit("operations", a.byteLength / 2);
  meter?.debit("traversed", 2 * a.byteLength);
  return true;
}
