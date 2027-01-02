import { SHA256_INITIAL_STATE } from "./SHA256_INITIAL_STATE";
import { SHA256_ROUND_CONSTANTS } from "./SHA256_ROUND_CONSTANTS";

/** The round constants as signed words, which an engine adds without a conversion. */
const ROUNDS: Int32Array = new Int32Array(SHA256_ROUND_CONSTANTS);
const INITIAL: Int32Array = new Int32Array(SHA256_INITIAL_STATE);
const SCRATCH_STATE: Int32Array = new Int32Array(8);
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
  const { length } = bytes;
  const reentrant: boolean = scratchInUse;
  scratchInUse = true;
  const state: Int32Array = reentrant ? new Int32Array(INITIAL) : SCRATCH_STATE;
  const words: Int32Array = reentrant ? new Int32Array(64) : SCRATCH_WORDS;
  if (!reentrant) state.set(INITIAL);
  try {
    const whole: number = Math.floor(length / 64);
    for (let block: number = 0; block < whole; ++block) {
      let at: number = block * 64;
      for (let i: number = 0; i < 16; ++i, at += 4)
        words[i] =
          (bytes[at]! << 24) | (bytes[at + 1]! << 16) | (bytes[at + 2]! << 8) | bytes[at + 3]!;
      compress(state, words);
    }

    // Padding: the 0x80 terminator, zeroes, and the 64-bit big-endian bit
    // length, in one block when the tail leaves room for nine bytes, else two.
    const start: number = whole * 64;
    const tail: number = length - start;
    words.fill(0, 0, 16);
    for (let i: number = 0; i < tail; ++i)
      words[i >> 2]! |= bytes[start + i]! << (24 - 8 * (i & 3));
    words[tail >> 2]! |= 0x80 << (24 - 8 * (tail & 3));
    if (tail + 9 > 64) {
      compress(state, words);
      words.fill(0, 0, 16);
    }
    words[14] = Math.floor(length / 0x20000000);
    words[15] = length << 3;
    compress(state, words);

    let text: string = "sha256:";
    for (let i: number = 0; i < 8; ++i) {
      const w: number = state[i]! >>> 0;
      text += HEX[w >>> 24]! + HEX[(w >>> 16) & 0xff]! + HEX[(w >>> 8) & 0xff]! + HEX[w & 0xff]!;
    }
    return text;
  } finally {
    if (!reentrant) scratchInUse = false;
  }
}

/**
 * Compress the block in the first 16 words into the state (FIPS 180-4 section 6.2.2).
 * The other 48 words take the message schedule.
 *
 * Eight rounds stand written out, after which every working variable is back in its own
 * place, so none is moved. The majority of `a`, `b` and `c` is `b ^ ((a ^ b) & (b ^ c))`,
 * whose last term is the `a ^ b` of the round before.
 */
function compress(state: Int32Array, w: Int32Array): void {
  for (let i: number = 16; i < 64; ++i) {
    const p: number = w[i - 15]!;
    const q: number = w[i - 2]!;
    w[i] = (w[i - 16]! + w[i - 7]! +
      (((p >>> 7) | (p << 25)) ^ ((p >>> 18) | (p << 14)) ^ (p >>> 3)) +
      (((q >>> 17) | (q << 15)) ^ ((q >>> 19) | (q << 13)) ^ (q >>> 10))) | 0;
  }
  let a: number = state[0]!;
  let b: number = state[1]!;
  let c: number = state[2]!;
  let d: number = state[3]!;
  let e: number = state[4]!;
  let f: number = state[5]!;
  let g: number = state[6]!;
  let h: number = state[7]!;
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
  state[0]! += a;
  state[1]! += b;
  state[2]! += c;
  state[3]! += d;
  state[4]! += e;
  state[5]! += f;
  state[6]! += g;
  state[7]! += h;
}
