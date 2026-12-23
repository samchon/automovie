/**
 * PNG colour types and the bit depths each allows: greyscale, RGB, palette,
 * greyscale-alpha and RGBA.
 *
 * @reference W3C PNG specification, third edition, section 11.2.1.
 */
export const COLOUR_TYPES: ReadonlyMap<number, readonly number[]> = new Map([
  [0, [1, 2, 4, 8, 16]],
  [2, [8, 16]],
  [3, [1, 2, 4, 8]],
  [4, [8, 16]],
  [6, [8, 16]],
]);
