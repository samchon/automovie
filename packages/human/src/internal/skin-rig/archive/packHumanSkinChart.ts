import { deflateSync } from "fflate/browser";

const IS_LITTLE_ENDIAN: boolean =
  new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;

/**
 * A ring repeats both its owner and its station. Keep each binary64 triple
 * together so a repeated angular grid can reuse the preceding ring.
 * Keep small charts directly viewable, up to one 32 KiB DEFLATE window
 * of samples per byte plane in the three chart components.
 */
export function packHumanSkinChart(field: Float64Array): Uint8Array | null {
  if (field.length < 3 * 32768 || field.length % 3 !== 0) return null;
  let bytes: Uint8Array;
  if (IS_LITTLE_ENDIAN) {
    bytes = new Uint8Array(field.buffer, field.byteOffset, field.byteLength);
  } else {
    bytes = new Uint8Array(field.byteLength);
    const view = new DataView(bytes.buffer);
    for (let i = 0; i < field.length; ++i)
      view.setFloat64(8 * i, field[i]!, true);
  }
  const packed = deflateSync(bytes, { level: 1 });
  return packed.length + 64 < bytes.length ? packed : null;
}
