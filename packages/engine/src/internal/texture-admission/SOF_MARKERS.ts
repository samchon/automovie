/**
 * The frame-header markers that carry a JPEG's dimensions.
 *
 * `0xC0`–`0xCF` are start-of-frame EXCEPT `0xC4` (Huffman tables), `0xC8` (a
 * reserved JPEG extension) and `0xCC` (arithmetic coding conditioning), which
 * are ordinary segments that happen to sit in the same range. Reading a size
 * out of one of those would report a table length as a pixel count.
 */
export const SOF_MARKERS: ReadonlySet<number> = new Set([
  0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
]);
