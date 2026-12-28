import type { IBrands } from "./IBrands";
import type { InputKinds } from "./InputKinds";
import { isArrayBuffer } from "./isArrayBuffer";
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
  provenPlain?: WeakSet<object>,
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
  if (provenPlain?.has(a)) return false;
  const kind = known.get(a);
  if (kind === undefined) {
    if (!isArrayBuffer(a, brands)) return false;
    known.set(a, "buffer");
  } else if (kind !== "buffer") return false;
  try {
    // Construct both views even at length zero. Detached storage cannot supply one.
    return sameNumbers(new Uint8Array(a as ArrayBuffer), new Uint8Array(b));
  } catch {
    return false;
  }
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
