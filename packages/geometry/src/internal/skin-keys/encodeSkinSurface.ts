import type { ISkinSurface } from "./ISkinSurface";

/**
 * Write a surface to bytes, without what its shading reads.
 *
 * The arrays follow one header of the unit and their lengths, the widest numbers
 * first, so each lies where a view of it may start.
 */
export function encodeSkinSurface(surface: ISkinSurface): Uint8Array<ArrayBuffer> {
  const { unit, corrected, shading, vertices, shifts, shaded, turns }: ISkinSurface = surface;
  const arrays: readonly ArrayBufferView[] = [shifts, vertices, shaded, turns, corrected, shading];
  const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(
    arrays.reduce((sum: number, { byteLength }): number => sum + byteLength, HEADER),
  );
  const header: DataView = new DataView(bytes.buffer);
  header.setFloat64(0, unit, true);
  let at: number = HEADER;
  arrays.forEach(({ buffer, byteOffset, byteLength }: ArrayBufferView, i: number): void => {
    header.setUint32(8 + 4 * i, byteLength, true);
    bytes.set(new Uint8Array(buffer, byteOffset, byteLength), at);
    at += byteLength;
  });
  return bytes;
}

/** Bytes of the unit and six lengths. */
const HEADER: number = 32;
