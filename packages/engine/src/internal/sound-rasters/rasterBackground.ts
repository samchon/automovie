/*
 * Allocate a fresh opaque dark RGBA canvas; allocation failure propagates
 * before any raster is published.
 */
export function rasterBackground(
  width: number,
  height: number,
): Uint8Array<ArrayBufferLike> {
  const rgba: Uint8Array<ArrayBuffer> = new Uint8Array(width * height * 4);
  for (let index: number = 0; index < rgba.length; index += 4) {
    rgba[index] = 8;
    rgba[index + 1] = 15;
    rgba[index + 2] = 28;
    rgba[index + 3] = 255;
  }
  return rgba;
}
