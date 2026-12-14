/**
 * Hash a byte iterable with 64-bit FNV-1a.
 *
 * Read each value's low eight bits after integer conversion. The result
 * contains sixteen lowercase hexadecimal digits. An empty iterable returns
 * the FNV-1a offset basis.
 */
export function hashFnv1a64(bytes: Iterable<number>): string {
  let high: number = 0xcbf29ce4;
  let low: number = 0x84222325;
  for (const byte of bytes) {
    low = (low ^ (byte & 0xff)) >>> 0;
    const product: number = low * 0x1b3;
    high =
      (Math.imul(high, 0x1b3) +
        Math.floor(product / 0x100000000) +
        (low << 8)) >>>
      0;
    low = product >>> 0;
  }
  return high.toString(16).padStart(8, "0") + low.toString(16).padStart(8, "0");
}
