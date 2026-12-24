import { deflateSync } from "fflate/browser";

const IS_LITTLE_ENDIAN: boolean =
  new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;

/**
 * Shuffle the four little-endian byte planes of a binary32 position stream.
 * Exponents and signs then share a dictionary without rounding any component.
 * Retain raw tensors below one page and whenever the packed record is larger.
 */
export function packHumanSkinPositions(
  field: ArrayLike<number | null>,
): Uint8Array | null {
  const count = field.length;
  if (count < 1024 || count % 3 !== 0) return null;
  const planes = new Uint8Array(4 * count);
  if (IS_LITTLE_ENDIAN && field instanceof Float32Array) {
    const src = new Uint8Array(
      field.buffer,
      field.byteOffset,
      field.byteLength,
    );
    const p1 = count;
    const p2 = 2 * count;
    const p3 = 3 * count;
    for (let i = 0, o = 0; i < count; ++i, o += 4) {
      planes[i] = src[o]!;
      planes[p1 + i] = src[o + 1]!;
      planes[p2 + i] = src[o + 2]!;
      planes[p3 + i] = src[o + 3]!;
    }
  } else {
    const word = new DataView(new ArrayBuffer(4));
    for (let i = 0; i < count; ++i) {
      word.setFloat32(0, field[i]!, true);
      for (let j = 0; j < 4; ++j) planes[j * count + i] = word.getUint8(j);
    }
  }
  const packed = deflateSync(planes, { level: 1 });
  // Bound aggregate decoded position storage to eight times its wire size.
  // Even signed input cannot request arbitrary allocations through metadata.
  return packed.length * 8 >= planes.length && packed.length + 64 < planes.length
    ? packed
    : null;
}
