import { deflateSync } from "fflate/browser";

/**
 * A ring repeats both its owner and its station. Keep each binary64 triple
 * together so a repeated angular grid can reuse the preceding ring.
 * Keep small charts directly viewable, up to one 32 KiB DEFLATE window
 * of samples per byte plane in the three chart components.
 */
export function packHumanSkinChart(field: Float64Array): Uint8Array | null {
  if (field.length < 3 * 32768 || field.length % 3 !== 0) return null;
  const bytes = new Uint8Array(field.byteLength);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < field.length; ++i)
    view.setFloat64(8 * i, field[i]!, true);
  const packed = deflateSync(bytes, { level: 1 });
  return packed.length + 64 < bytes.length ? packed : null;
}
