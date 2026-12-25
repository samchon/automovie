import { encodeUtf8Bytes } from "./encodeUtf8Bytes";

/**
 * A deterministic 32-bit FNV-1a hash of a UTF-8 string.
 *
 * Uses the standard 32-bit FNV-1a offset basis `0x811c9dc5` (`2166136261`) and prime
 * `16777619 = 2^24 + 2^8 + 2^7 + 2^4 + 2^1 + 1` (implemented via shifts and additions
 * modulo `2^32` to avoid binary64 precision loss). Applies to arbitrary UTF-8 strings.
 *
 * @reference [Fowler, Noll, Vo & Eastlake, The FNV Non-Cryptographic Hash Algorithm](https://datatracker.ietf.org/doc/html/draft-eastlake-fnv-17)
 */
export function hashRenderId32(text: string): number {
  let hash: number = 0x811c9dc5;
  const bytes: number[] = encodeUtf8Bytes(text);
  for (const byte of bytes) {
    hash = (hash ^ byte) >>> 0;
    // hash * 16777619 without losing the high bits to float rounding.
    hash =
      (hash +
        ((hash << 1) >>> 0) +
        ((hash << 4) >>> 0) +
        ((hash << 7) >>> 0) +
        ((hash << 8) >>> 0) +
        ((hash << 24) >>> 0)) >>>
      0;
  }
  return hash >>> 0;
}
