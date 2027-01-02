import { SHA256_INITIAL_STATE } from "./SHA256_INITIAL_STATE";
import { SHA256_ROUND_CONSTANTS } from "./SHA256_ROUND_CONSTANTS";

/** The round constants as signed words, which an engine adds without a conversion. */
const ROUNDS: Int32Array = new Int32Array(SHA256_ROUND_CONSTANTS);
const H0: number = SHA256_INITIAL_STATE[0]! | 0;
const H1: number = SHA256_INITIAL_STATE[1]! | 0;
const H2: number = SHA256_INITIAL_STATE[2]! | 0;
const H3: number = SHA256_INITIAL_STATE[3]! | 0;
const H4: number = SHA256_INITIAL_STATE[4]! | 0;
const H5: number = SHA256_INITIAL_STATE[5]! | 0;
const H6: number = SHA256_INITIAL_STATE[6]! | 0;
const H7: number = SHA256_INITIAL_STATE[7]! | 0;
const SCRATCH_WORDS: Int32Array = new Int32Array(64);
const HEX: readonly string[] = Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
let scratchInUse: boolean = false;

/**
 * SHA-256 (FIPS 180-4) of a byte sequence, as `sha256:` and lowercase
 * hexadecimal. Each byte is read once and none is copied.
 *
 * @reference NIST FIPS PUB 180-4 (2015), "Secure Hash Standard (SHS)", §§4.2.2,
 *   5.1.1, 5.3.3, 6.2.
 */
export function digestSha256Bytes(bytes: ArrayLike<number>): string {
  const reentrant: boolean = scratchInUse;
  scratchInUse = true;
  const words: Int32Array = reentrant ? new Int32Array(64) : SCRATCH_WORDS;
  try {
    return digestBlocks(bytes, bytes.length, words);
  } finally {
    if (!reentrant) scratchInUse = false;
  }
}

/**
 * Run the FIPS 180-4 block loop with the 8-word hash state held in local
 * 32-bit integer registers and an in-place 64-word message schedule.
 *
 * Eight rounds stand written out, after which every working variable is back in
 * its own place, so none is moved. The majority of `a`, `b` and `c` is
 * `b ^ ((a ^ b) & (b ^ c))`, whose last term is the `a ^ b` of the round before.
 */
function digestBlocks(
  bytes: ArrayLike<number>,
  length: number,
  w: Int32Array,
): string {
  let h0: number = H0;
  let h1: number = H1;
  let h2: number = H2;
  let h3: number = H3;
  let h4: number = H4;
  let h5: number = H5;
  let h6: number = H6;
  let h7: number = H7;
  const wholeBlocks: number = Math.floor(length / 64);
  const tail: number = length - wholeBlocks * 64;
  const totalBlocks: number = wholeBlocks + (tail + 9 > 64 ? 2 : 1);
  let at: number = 0;

  for (let block: number = 0; block < totalBlocks; ++block) {
    if (block < wholeBlocks) {
      w[0] = (bytes[at]! << 24) | (bytes[at + 1]! << 16) | (bytes[at + 2]! << 8) | bytes[at + 3]!;
      w[1] = (bytes[at + 4]! << 24) | (bytes[at + 5]! << 16) | (bytes[at + 6]! << 8) | bytes[at + 7]!;
      w[2] = (bytes[at + 8]! << 24) | (bytes[at + 9]! << 16) | (bytes[at + 10]! << 8) | bytes[at + 11]!;
      w[3] = (bytes[at + 12]! << 24) | (bytes[at + 13]! << 16) | (bytes[at + 14]! << 8) | bytes[at + 15]!;
      w[4] = (bytes[at + 16]! << 24) | (bytes[at + 17]! << 16) | (bytes[at + 18]! << 8) | bytes[at + 19]!;
      w[5] = (bytes[at + 20]! << 24) | (bytes[at + 21]! << 16) | (bytes[at + 22]! << 8) | bytes[at + 23]!;
      w[6] = (bytes[at + 24]! << 24) | (bytes[at + 25]! << 16) | (bytes[at + 26]! << 8) | bytes[at + 27]!;
      w[7] = (bytes[at + 28]! << 24) | (bytes[at + 29]! << 16) | (bytes[at + 30]! << 8) | bytes[at + 31]!;
      w[8] = (bytes[at + 32]! << 24) | (bytes[at + 33]! << 16) | (bytes[at + 34]! << 8) | bytes[at + 35]!;
      w[9] = (bytes[at + 36]! << 24) | (bytes[at + 37]! << 16) | (bytes[at + 38]! << 8) | bytes[at + 39]!;
      w[10] = (bytes[at + 40]! << 24) | (bytes[at + 41]! << 16) | (bytes[at + 42]! << 8) | bytes[at + 43]!;
      w[11] = (bytes[at + 44]! << 24) | (bytes[at + 45]! << 16) | (bytes[at + 46]! << 8) | bytes[at + 47]!;
      w[12] = (bytes[at + 48]! << 24) | (bytes[at + 49]! << 16) | (bytes[at + 50]! << 8) | bytes[at + 51]!;
      w[13] = (bytes[at + 52]! << 24) | (bytes[at + 53]! << 16) | (bytes[at + 54]! << 8) | bytes[at + 55]!;
      w[14] = (bytes[at + 56]! << 24) | (bytes[at + 57]! << 16) | (bytes[at + 58]! << 8) | bytes[at + 59]!;
      w[15] = (bytes[at + 60]! << 24) | (bytes[at + 61]! << 16) | (bytes[at + 62]! << 8) | bytes[at + 63]!;
      at += 64;
    } else if (block === wholeBlocks) {
      // Padding: pack full tail words, append the 0x80 terminator, zero the rest,
      // and write the 64-bit big-endian bit length when it fits in this block.
      const fullTailWords: number = tail >> 2;
      for (let i: number = 0; i < fullTailWords; ++i, at += 4)
        w[i] = (bytes[at]! << 24) | (bytes[at + 1]! << 16) | (bytes[at + 2]! << 8) | bytes[at + 3]!;
      const rem: number = tail & 3;
      if (rem === 0)
        w[fullTailWords] = 0x80000000 | 0;
      else if (rem === 1)
        w[fullTailWords] = (bytes[at]! << 24) | 0x00800000;
      else if (rem === 2)
        w[fullTailWords] = (bytes[at]! << 24) | (bytes[at + 1]! << 16) | 0x00008000;
      else
        w[fullTailWords] = (bytes[at]! << 24) | (bytes[at + 1]! << 16) | (bytes[at + 2]! << 8) | 0x00000080;
      for (let i: number = fullTailWords + 1; i < 16; ++i) w[i] = 0;
      if (block === totalBlocks - 1) {
        w[14] = Math.floor(length / 0x20000000);
        w[15] = length << 3;
      }
    } else {
      for (let i: number = 0; i < 14; ++i) w[i] = 0;
      w[14] = Math.floor(length / 0x20000000);
      w[15] = length << 3;
    }

    for (let i: number = 16; i < 64; ++i) {
      const p: number = w[i - 15]!;
      const q: number = w[i - 2]!;
      w[i] = (w[i - 16]! + w[i - 7]! +
        (((p >>> 7) | (p << 25)) ^ ((p >>> 18) | (p << 14)) ^ (p >>> 3)) +
        (((q >>> 17) | (q << 15)) ^ ((q >>> 19) | (q << 13)) ^ (q >>> 10))) | 0;
    }
    let a: number = h0;
    let b: number = h1;
    let c: number = h2;
    let d: number = h3;
    let e: number = h4;
    let f: number = h5;
    let g: number = h6;
    let h: number = h7;
    let t: number;
    let x: number;
    let y: number = b ^ c;
    for (let i: number = 0; i < 64; i += 8) {
      t = (h + (g ^ (e & (f ^ g))) + ROUNDS[i]! + w[i]! +
        (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7)))) | 0;
      d = (d + t) | 0;
      x = a ^ b;
      h = (t + (b ^ (x & y)) +
        (((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10)))) | 0;

      t = (g + (f ^ (d & (e ^ f))) + ROUNDS[i + 1]! + w[i + 1]! +
        (((d >>> 6) | (d << 26)) ^ ((d >>> 11) | (d << 21)) ^ ((d >>> 25) | (d << 7)))) | 0;
      c = (c + t) | 0;
      y = h ^ a;
      g = (t + (a ^ (y & x)) +
        (((h >>> 2) | (h << 30)) ^ ((h >>> 13) | (h << 19)) ^ ((h >>> 22) | (h << 10)))) | 0;

      t = (f + (e ^ (c & (d ^ e))) + ROUNDS[i + 2]! + w[i + 2]! +
        (((c >>> 6) | (c << 26)) ^ ((c >>> 11) | (c << 21)) ^ ((c >>> 25) | (c << 7)))) | 0;
      b = (b + t) | 0;
      x = g ^ h;
      f = (t + (h ^ (x & y)) +
        (((g >>> 2) | (g << 30)) ^ ((g >>> 13) | (g << 19)) ^ ((g >>> 22) | (g << 10)))) | 0;

      t = (e + (d ^ (b & (c ^ d))) + ROUNDS[i + 3]! + w[i + 3]! +
        (((b >>> 6) | (b << 26)) ^ ((b >>> 11) | (b << 21)) ^ ((b >>> 25) | (b << 7)))) | 0;
      a = (a + t) | 0;
      y = f ^ g;
      e = (t + (g ^ (y & x)) +
        (((f >>> 2) | (f << 30)) ^ ((f >>> 13) | (f << 19)) ^ ((f >>> 22) | (f << 10)))) | 0;

      t = (d + (c ^ (a & (b ^ c))) + ROUNDS[i + 4]! + w[i + 4]! +
        (((a >>> 6) | (a << 26)) ^ ((a >>> 11) | (a << 21)) ^ ((a >>> 25) | (a << 7)))) | 0;
      h = (h + t) | 0;
      x = e ^ f;
      d = (t + (f ^ (x & y)) +
        (((e >>> 2) | (e << 30)) ^ ((e >>> 13) | (e << 19)) ^ ((e >>> 22) | (e << 10)))) | 0;

      t = (c + (b ^ (h & (a ^ b))) + ROUNDS[i + 5]! + w[i + 5]! +
        (((h >>> 6) | (h << 26)) ^ ((h >>> 11) | (h << 21)) ^ ((h >>> 25) | (h << 7)))) | 0;
      g = (g + t) | 0;
      y = d ^ e;
      c = (t + (e ^ (y & x)) +
        (((d >>> 2) | (d << 30)) ^ ((d >>> 13) | (d << 19)) ^ ((d >>> 22) | (d << 10)))) | 0;

      t = (b + (a ^ (g & (h ^ a))) + ROUNDS[i + 6]! + w[i + 6]! +
        (((g >>> 6) | (g << 26)) ^ ((g >>> 11) | (g << 21)) ^ ((g >>> 25) | (g << 7)))) | 0;
      f = (f + t) | 0;
      x = c ^ d;
      b = (t + (d ^ (x & y)) +
        (((c >>> 2) | (c << 30)) ^ ((c >>> 13) | (c << 19)) ^ ((c >>> 22) | (c << 10)))) | 0;

      t = (a + (h ^ (f & (g ^ h))) + ROUNDS[i + 7]! + w[i + 7]! +
        (((f >>> 6) | (f << 26)) ^ ((f >>> 11) | (f << 21)) ^ ((f >>> 25) | (f << 7)))) | 0;
      e = (e + t) | 0;
      y = b ^ c;
      a = (t + (c ^ (y & x)) +
        (((b >>> 2) | (b << 30)) ^ ((b >>> 13) | (b << 19)) ^ ((b >>> 22) | (b << 10)))) | 0;
    }
    h0 = (h0 + a) | 0;
    h1 = (h1 + b) | 0;
    h2 = (h2 + c) | 0;
    h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0;
    h5 = (h5 + f) | 0;
    h6 = (h6 + g) | 0;
    h7 = (h7 + h) | 0;
  }

  return "sha256:" +
    HEX[(h0 >>> 24) & 0xff]! + HEX[(h0 >>> 16) & 0xff]! + HEX[(h0 >>> 8) & 0xff]! + HEX[h0 & 0xff]! +
    HEX[(h1 >>> 24) & 0xff]! + HEX[(h1 >>> 16) & 0xff]! + HEX[(h1 >>> 8) & 0xff]! + HEX[h1 & 0xff]! +
    HEX[(h2 >>> 24) & 0xff]! + HEX[(h2 >>> 16) & 0xff]! + HEX[(h2 >>> 8) & 0xff]! + HEX[h2 & 0xff]! +
    HEX[(h3 >>> 24) & 0xff]! + HEX[(h3 >>> 16) & 0xff]! + HEX[(h3 >>> 8) & 0xff]! + HEX[h3 & 0xff]! +
    HEX[(h4 >>> 24) & 0xff]! + HEX[(h4 >>> 16) & 0xff]! + HEX[(h4 >>> 8) & 0xff]! + HEX[h4 & 0xff]! +
    HEX[(h5 >>> 24) & 0xff]! + HEX[(h5 >>> 16) & 0xff]! + HEX[(h5 >>> 8) & 0xff]! + HEX[h5 & 0xff]! +
    HEX[(h6 >>> 24) & 0xff]! + HEX[(h6 >>> 16) & 0xff]! + HEX[(h6 >>> 8) & 0xff]! + HEX[h6 & 0xff]! +
    HEX[(h7 >>> 24) & 0xff]! + HEX[(h7 >>> 16) & 0xff]! + HEX[(h7 >>> 8) & 0xff]! + HEX[h7 & 0xff]!;
}
