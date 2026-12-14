/**
 * Write one row-major opaque RGBA pixel at admitted coordinates.
 */
export function setPixel(
  rgba: Uint8Array<ArrayBufferLike>,
  width: number,
  x: number,
  y: number,
  red: number,
  green: number,
  blue: number,
): void {
  const index: number = (y * width + x) * 4;
  rgba[index] = red;
  rgba[index + 1] = green;
  rgba[index + 2] = blue;
  rgba[index + 3] = 255;
}
