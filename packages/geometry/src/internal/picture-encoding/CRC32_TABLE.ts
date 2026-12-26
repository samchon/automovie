/**
 * Reflected slice-by-8 CRC-32 tables (`8 × 256` entries) of polynomial
 * `0xEDB88320` (PNG annex D). Entries `0..255` hold the standard single-byte
 * table `T0`; slice `k` (`1..7`) occupies `[256 * k, 256 * k + 256)`.
 */
export const CRC32_TABLE: Uint32Array = ((): Uint32Array => {
  const table: Uint32Array = new Uint32Array(2048);
  for (let n: number = 0; n < 256; ++n) {
    let c: number = n;
    for (let k: number = 0; k < 8; ++k)
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  for (let slice: number = 1; slice < 8; ++slice) {
    const prevBase: number = (slice - 1) << 8;
    const base: number = slice << 8;
    for (let n: number = 0; n < 256; ++n) {
      const prev: number = table[prevBase + n]!;
      table[base + n] = ((prev >>> 8) ^ table[prev & 0xff]!) >>> 0;
    }
  }
  return table;
})();
