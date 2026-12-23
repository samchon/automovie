import type { ISkinSurface } from "./ISkinSurface";

/**
 * Read a surface that `encodeSkinSurface` wrote.
 *
 * @param bytes The surface's bytes, which it reads from then on.
 */
export function decodeSkinSurface(bytes: Uint8Array): ISkinSurface {
  const { buffer, byteOffset }: Uint8Array = bytes;
  const header: DataView = new DataView(buffer, byteOffset);
  let at: number = byteOffset + 32;
  const starts: number[] = [];
  const sizes: number[] = [];
  for (let i: number = 0; i < 6; ++i) {
    const size: number = header.getUint32(8 + 4 * i, true);
    starts.push(at);
    sizes.push(size);
    at += size;
  }
  if (at !== byteOffset + bytes.byteLength) throw new Error("A stored skin surface has another length.");
  return {
    unit: header.getFloat64(0, true),
    shifts: new Float64Array(buffer, starts[0]!, sizes[0]! / 8),
    vertices: new Int32Array(buffer, starts[1]!, sizes[1]! / 4),
    shaded: new Int32Array(buffer, starts[2]!, sizes[2]! / 4),
    turns: new Float32Array(buffer, starts[3]!, sizes[3]! / 4),
    corrected: new Int16Array(buffer, starts[4]!, sizes[4]! / 2),
    shading: new Int16Array(buffer, starts[5]!, sizes[5]! / 2),
    offsets: null,
  };
}
