/**
 * Reflected CRC-32 table of polynomial 0xEDB88320 (PNG annex D).
 */
export const CRC32_TABLE: Uint32Array = ((): Uint32Array => {
  const table: Uint32Array = new Uint32Array(256);
  for (let n: number = 0; n < 256; ++n) {
    let c: number = n;
    for (let k: number = 0; k < 8; ++k)
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
