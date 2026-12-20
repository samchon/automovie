/**
 * `\x89PNG\r\n\x1a\n`, then a 25-byte IHDR whose first two fields are the size.
 */
export const PNG_SIGNATURE: number[] = [
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
];
