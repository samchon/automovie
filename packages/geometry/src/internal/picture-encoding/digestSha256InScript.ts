import { SHA256_INITIAL_STATE } from "./SHA256_INITIAL_STATE";
import { SHA256_ROUND_CONSTANTS } from "./SHA256_ROUND_CONSTANTS";

const K_INT32: Int32Array = new Int32Array(
  SHA256_ROUND_CONSTANTS.buffer,
  SHA256_ROUND_CONSTANTS.byteOffset,
  64,
);

/**
 * SHA-256 (FIPS 180-4) of a byte sequence, as `sha256:` and lowercase
 * hexadecimal. Whole blocks are read straight from the input; only the final
 * one or two padded blocks are copied.
 *
 * @reference NIST FIPS PUB 180-4 (2015), "Secure Hash Standard (SHS)", §§4.2.2,
 *   5.1.1, 5.3.3, 6.2.
 */
export function digestSha256InScript(bytes: Uint8Array): string {
  const state: Int32Array = new Int32Array(8);
  for (let i: number = 0; i < 8; ++i) state[i] = SHA256_INITIAL_STATE[i]! | 0;
  const whole: number = bytes.length >>> 6;
  for (let block: number = 0; block < whole; ++block)
    compressUint8Block(state, K_INT32, bytes, block << 6);

  // Padding: the 0x80 terminator, zeroes, and the 64-bit big-endian bit
  // length, in one block when the tail leaves room for nine bytes, else two.
  const wholeBytes: number = whole << 6;
  const tail: number = bytes.length - wholeBytes;
  const padBlocks: number = tail + 9 <= 64 ? 1 : 2;
  const padded: Uint8Array = new Uint8Array(padBlocks << 6);
  padded.set(bytes.subarray(wholeBytes));
  padded[tail] = 0x80;
  const bits: number = bytes.length * 8;
  const hi: number = Math.floor(bits / 0x100000000);
  const lo: number = bits >>> 0;
  const lenOff: number = padded.length - 8;
  padded[lenOff] = (hi >>> 24) & 0xff;
  padded[lenOff + 1] = (hi >>> 16) & 0xff;
  padded[lenOff + 2] = (hi >>> 8) & 0xff;
  padded[lenOff + 3] = hi & 0xff;
  padded[lenOff + 4] = (lo >>> 24) & 0xff;
  padded[lenOff + 5] = (lo >>> 16) & 0xff;
  padded[lenOff + 6] = (lo >>> 8) & 0xff;
  padded[lenOff + 7] = lo & 0xff;
  for (let block: number = 0; block < padBlocks; ++block)
    compressUint8Block(state, K_INT32, padded, block << 6);

  return (
    "sha256:" +
    (state[0]! >>> 0).toString(16).padStart(8, "0") +
    (state[1]! >>> 0).toString(16).padStart(8, "0") +
    (state[2]! >>> 0).toString(16).padStart(8, "0") +
    (state[3]! >>> 0).toString(16).padStart(8, "0") +
    (state[4]! >>> 0).toString(16).padStart(8, "0") +
    (state[5]! >>> 0).toString(16).padStart(8, "0") +
    (state[6]! >>> 0).toString(16).padStart(8, "0") +
    (state[7]! >>> 0).toString(16).padStart(8, "0")
  );
}

/**
 * Compress one 64-byte block from `src` at `off` in register-resident
 * 16-word rolling schedule (FIPS 180-4 section 6.2.2).
 */
function compressUint8Block(
  state: Int32Array,
  k: Int32Array,
  src: Uint8Array,
  off: number,
): void {
  let w0: number = (src[off]! <<
    24) |
    (src[off +
    1]! <<
    16) |
    (src[off +
    2]! <<
    8) |
    src[off +
    3]!;
  let w1: number = (src[off +
    4]! <<
    24) |
    (src[off +
    5]! <<
    16) |
    (src[off +
    6]! <<
    8) |
    src[off +
    7]!;
  let w2: number = (src[off +
    8]! <<
    24) |
    (src[off +
    9]! <<
    16) |
    (src[off +
    10]! <<
    8) |
    src[off +
    11]!;
  let w3: number = (src[off +
    12]! <<
    24) |
    (src[off +
    13]! <<
    16) |
    (src[off +
    14]! <<
    8) |
    src[off +
    15]!;
  let w4: number = (src[off +
    16]! <<
    24) |
    (src[off +
    17]! <<
    16) |
    (src[off +
    18]! <<
    8) |
    src[off +
    19]!;
  let w5: number = (src[off +
    20]! <<
    24) |
    (src[off +
    21]! <<
    16) |
    (src[off +
    22]! <<
    8) |
    src[off +
    23]!;
  let w6: number = (src[off +
    24]! <<
    24) |
    (src[off +
    25]! <<
    16) |
    (src[off +
    26]! <<
    8) |
    src[off +
    27]!;
  let w7: number = (src[off +
    28]! <<
    24) |
    (src[off +
    29]! <<
    16) |
    (src[off +
    30]! <<
    8) |
    src[off +
    31]!;
  let w8: number = (src[off +
    32]! <<
    24) |
    (src[off +
    33]! <<
    16) |
    (src[off +
    34]! <<
    8) |
    src[off +
    35]!;
  let w9: number = (src[off +
    36]! <<
    24) |
    (src[off +
    37]! <<
    16) |
    (src[off +
    38]! <<
    8) |
    src[off +
    39]!;
  let w10: number = (src[off +
    40]! <<
    24) |
    (src[off +
    41]! <<
    16) |
    (src[off +
    42]! <<
    8) |
    src[off +
    43]!;
  let w11: number = (src[off +
    44]! <<
    24) |
    (src[off +
    45]! <<
    16) |
    (src[off +
    46]! <<
    8) |
    src[off +
    47]!;
  let w12: number = (src[off +
    48]! <<
    24) |
    (src[off +
    49]! <<
    16) |
    (src[off +
    50]! <<
    8) |
    src[off +
    51]!;
  let w13: number = (src[off +
    52]! <<
    24) |
    (src[off +
    53]! <<
    16) |
    (src[off +
    54]! <<
    8) |
    src[off +
    55]!;
  let w14: number = (src[off +
    56]! <<
    24) |
    (src[off +
    57]! <<
    16) |
    (src[off +
    58]! <<
    8) |
    src[off +
    59]!;
  let w15: number = (src[off +
    60]! <<
    24) |
    (src[off +
    61]! <<
    16) |
    (src[off +
    62]! <<
    8) |
    src[off +
    63]!;
  let a: number = state[0]!;
  let b: number = state[1]!;
  let c: number = state[2]!;
  let d: number = state[3]!;
  let e: number = state[4]!;
  let f: number = state[5]!;
  let g: number = state[6]!;
  let h: number = state[7]!;
  for (let r: number = 0; r < 64; r += 16) {
    if (r > 0) {
      w0 =
        (w0 +
        (((w1 >>>
        7) |
        (w1 <<
        25)) ^
        ((w1 >>>
        18) |
        (w1 <<
        14)) ^
        (w1 >>>
        3)) +
        w9 +
        (((w14 >>>
        17) |
        (w14 <<
        15)) ^
        ((w14 >>>
        19) |
        (w14 <<
        13)) ^
        (w14 >>>
        10))) | 0;
      w1 =
        (w1 +
        (((w2 >>>
        7) |
        (w2 <<
        25)) ^
        ((w2 >>>
        18) |
        (w2 <<
        14)) ^
        (w2 >>>
        3)) +
        w10 +
        (((w15 >>>
        17) |
        (w15 <<
        15)) ^
        ((w15 >>>
        19) |
        (w15 <<
        13)) ^
        (w15 >>>
        10))) | 0;
      w2 =
        (w2 +
        (((w3 >>>
        7) |
        (w3 <<
        25)) ^
        ((w3 >>>
        18) |
        (w3 <<
        14)) ^
        (w3 >>>
        3)) +
        w11 +
        (((w0 >>>
        17) |
        (w0 <<
        15)) ^
        ((w0 >>>
        19) |
        (w0 <<
        13)) ^
        (w0 >>>
        10))) | 0;
      w3 =
        (w3 +
        (((w4 >>>
        7) |
        (w4 <<
        25)) ^
        ((w4 >>>
        18) |
        (w4 <<
        14)) ^
        (w4 >>>
        3)) +
        w12 +
        (((w1 >>>
        17) |
        (w1 <<
        15)) ^
        ((w1 >>>
        19) |
        (w1 <<
        13)) ^
        (w1 >>>
        10))) | 0;
      w4 =
        (w4 +
        (((w5 >>>
        7) |
        (w5 <<
        25)) ^
        ((w5 >>>
        18) |
        (w5 <<
        14)) ^
        (w5 >>>
        3)) +
        w13 +
        (((w2 >>>
        17) |
        (w2 <<
        15)) ^
        ((w2 >>>
        19) |
        (w2 <<
        13)) ^
        (w2 >>>
        10))) | 0;
      w5 =
        (w5 +
        (((w6 >>>
        7) |
        (w6 <<
        25)) ^
        ((w6 >>>
        18) |
        (w6 <<
        14)) ^
        (w6 >>>
        3)) +
        w14 +
        (((w3 >>>
        17) |
        (w3 <<
        15)) ^
        ((w3 >>>
        19) |
        (w3 <<
        13)) ^
        (w3 >>>
        10))) | 0;
      w6 =
        (w6 +
        (((w7 >>>
        7) |
        (w7 <<
        25)) ^
        ((w7 >>>
        18) |
        (w7 <<
        14)) ^
        (w7 >>>
        3)) +
        w15 +
        (((w4 >>>
        17) |
        (w4 <<
        15)) ^
        ((w4 >>>
        19) |
        (w4 <<
        13)) ^
        (w4 >>>
        10))) | 0;
      w7 =
        (w7 +
        (((w8 >>>
        7) |
        (w8 <<
        25)) ^
        ((w8 >>>
        18) |
        (w8 <<
        14)) ^
        (w8 >>>
        3)) +
        w0 +
        (((w5 >>>
        17) |
        (w5 <<
        15)) ^
        ((w5 >>>
        19) |
        (w5 <<
        13)) ^
        (w5 >>>
        10))) | 0;
      w8 =
        (w8 +
        (((w9 >>>
        7) |
        (w9 <<
        25)) ^
        ((w9 >>>
        18) |
        (w9 <<
        14)) ^
        (w9 >>>
        3)) +
        w1 +
        (((w6 >>>
        17) |
        (w6 <<
        15)) ^
        ((w6 >>>
        19) |
        (w6 <<
        13)) ^
        (w6 >>>
        10))) | 0;
      w9 =
        (w9 +
        (((w10 >>>
        7) |
        (w10 <<
        25)) ^
        ((w10 >>>
        18) |
        (w10 <<
        14)) ^
        (w10 >>>
        3)) +
        w2 +
        (((w7 >>>
        17) |
        (w7 <<
        15)) ^
        ((w7 >>>
        19) |
        (w7 <<
        13)) ^
        (w7 >>>
        10))) | 0;
      w10 =
        (w10 +
        (((w11 >>>
        7) |
        (w11 <<
        25)) ^
        ((w11 >>>
        18) |
        (w11 <<
        14)) ^
        (w11 >>>
        3)) +
        w3 +
        (((w8 >>>
        17) |
        (w8 <<
        15)) ^
        ((w8 >>>
        19) |
        (w8 <<
        13)) ^
        (w8 >>>
        10))) | 0;
      w11 =
        (w11 +
        (((w12 >>>
        7) |
        (w12 <<
        25)) ^
        ((w12 >>>
        18) |
        (w12 <<
        14)) ^
        (w12 >>>
        3)) +
        w4 +
        (((w9 >>>
        17) |
        (w9 <<
        15)) ^
        ((w9 >>>
        19) |
        (w9 <<
        13)) ^
        (w9 >>>
        10))) | 0;
      w12 =
        (w12 +
        (((w13 >>>
        7) |
        (w13 <<
        25)) ^
        ((w13 >>>
        18) |
        (w13 <<
        14)) ^
        (w13 >>>
        3)) +
        w5 +
        (((w10 >>>
        17) |
        (w10 <<
        15)) ^
        ((w10 >>>
        19) |
        (w10 <<
        13)) ^
        (w10 >>>
        10))) | 0;
      w13 =
        (w13 +
        (((w14 >>>
        7) |
        (w14 <<
        25)) ^
        ((w14 >>>
        18) |
        (w14 <<
        14)) ^
        (w14 >>>
        3)) +
        w6 +
        (((w11 >>>
        17) |
        (w11 <<
        15)) ^
        ((w11 >>>
        19) |
        (w11 <<
        13)) ^
        (w11 >>>
        10))) | 0;
      w14 =
        (w14 +
        (((w15 >>>
        7) |
        (w15 <<
        25)) ^
        ((w15 >>>
        18) |
        (w15 <<
        14)) ^
        (w15 >>>
        3)) +
        w7 +
        (((w12 >>>
        17) |
        (w12 <<
        15)) ^
        ((w12 >>>
        19) |
        (w12 <<
        13)) ^
        (w12 >>>
        10))) | 0;
      w15 =
        (w15 +
        (((w0 >>>
        7) |
        (w0 <<
        25)) ^
        ((w0 >>>
        18) |
        (w0 <<
        14)) ^
        (w0 >>>
        3)) +
        w8 +
        (((w13 >>>
        17) |
        (w13 <<
        15)) ^
        ((w13 >>>
        19) |
        (w13 <<
        13)) ^
        (w13 >>>
        10))) | 0;
    }
    let t1: number;
    t1 =
      (h +
      (((e >>>
      6) |
      (e <<
      26)) ^
      ((e >>>
      11) |
      (e <<
      21)) ^
      ((e >>>
      25) |
      (e <<
      7))) +
      (g ^
      (e &
      (f ^
      g))) +
      k[r]! +
      w0) | 0;
    d = (d + t1) | 0;
    h =
      (t1 +
      (((a >>>
      2) |
      (a <<
      30)) ^
      ((a >>>
      13) |
      (a <<
      19)) ^
      ((a >>>
      22) |
      (a <<
      10))) +
      ((a &
      b) |
      (c &
      (a |
      b)))) | 0;
    t1 =
      (g +
      (((d >>>
      6) |
      (d <<
      26)) ^
      ((d >>>
      11) |
      (d <<
      21)) ^
      ((d >>>
      25) |
      (d <<
      7))) +
      (f ^
      (d &
      (e ^
      f))) +
      k[r +
      1]! +
      w1) | 0;
    c = (c + t1) | 0;
    g =
      (t1 +
      (((h >>>
      2) |
      (h <<
      30)) ^
      ((h >>>
      13) |
      (h <<
      19)) ^
      ((h >>>
      22) |
      (h <<
      10))) +
      ((h &
      a) |
      (b &
      (h |
      a)))) | 0;
    t1 =
      (f +
      (((c >>>
      6) |
      (c <<
      26)) ^
      ((c >>>
      11) |
      (c <<
      21)) ^
      ((c >>>
      25) |
      (c <<
      7))) +
      (e ^
      (c &
      (d ^
      e))) +
      k[r +
      2]! +
      w2) | 0;
    b = (b + t1) | 0;
    f =
      (t1 +
      (((g >>>
      2) |
      (g <<
      30)) ^
      ((g >>>
      13) |
      (g <<
      19)) ^
      ((g >>>
      22) |
      (g <<
      10))) +
      ((g &
      h) |
      (a &
      (g |
      h)))) | 0;
    t1 =
      (e +
      (((b >>>
      6) |
      (b <<
      26)) ^
      ((b >>>
      11) |
      (b <<
      21)) ^
      ((b >>>
      25) |
      (b <<
      7))) +
      (d ^
      (b &
      (c ^
      d))) +
      k[r +
      3]! +
      w3) | 0;
    a = (a + t1) | 0;
    e =
      (t1 +
      (((f >>>
      2) |
      (f <<
      30)) ^
      ((f >>>
      13) |
      (f <<
      19)) ^
      ((f >>>
      22) |
      (f <<
      10))) +
      ((f &
      g) |
      (h &
      (f |
      g)))) | 0;
    t1 =
      (d +
      (((a >>>
      6) |
      (a <<
      26)) ^
      ((a >>>
      11) |
      (a <<
      21)) ^
      ((a >>>
      25) |
      (a <<
      7))) +
      (c ^
      (a &
      (b ^
      c))) +
      k[r +
      4]! +
      w4) | 0;
    h = (h + t1) | 0;
    d =
      (t1 +
      (((e >>>
      2) |
      (e <<
      30)) ^
      ((e >>>
      13) |
      (e <<
      19)) ^
      ((e >>>
      22) |
      (e <<
      10))) +
      ((e &
      f) |
      (g &
      (e |
      f)))) | 0;
    t1 =
      (c +
      (((h >>>
      6) |
      (h <<
      26)) ^
      ((h >>>
      11) |
      (h <<
      21)) ^
      ((h >>>
      25) |
      (h <<
      7))) +
      (b ^
      (h &
      (a ^
      b))) +
      k[r +
      5]! +
      w5) | 0;
    g = (g + t1) | 0;
    c =
      (t1 +
      (((d >>>
      2) |
      (d <<
      30)) ^
      ((d >>>
      13) |
      (d <<
      19)) ^
      ((d >>>
      22) |
      (d <<
      10))) +
      ((d &
      e) |
      (f &
      (d |
      e)))) | 0;
    t1 =
      (b +
      (((g >>>
      6) |
      (g <<
      26)) ^
      ((g >>>
      11) |
      (g <<
      21)) ^
      ((g >>>
      25) |
      (g <<
      7))) +
      (a ^
      (g &
      (h ^
      a))) +
      k[r +
      6]! +
      w6) | 0;
    f = (f + t1) | 0;
    b =
      (t1 +
      (((c >>>
      2) |
      (c <<
      30)) ^
      ((c >>>
      13) |
      (c <<
      19)) ^
      ((c >>>
      22) |
      (c <<
      10))) +
      ((c &
      d) |
      (e &
      (c |
      d)))) | 0;
    t1 =
      (a +
      (((f >>>
      6) |
      (f <<
      26)) ^
      ((f >>>
      11) |
      (f <<
      21)) ^
      ((f >>>
      25) |
      (f <<
      7))) +
      (h ^
      (f &
      (g ^
      h))) +
      k[r +
      7]! +
      w7) | 0;
    e = (e + t1) | 0;
    a =
      (t1 +
      (((b >>>
      2) |
      (b <<
      30)) ^
      ((b >>>
      13) |
      (b <<
      19)) ^
      ((b >>>
      22) |
      (b <<
      10))) +
      ((b &
      c) |
      (d &
      (b |
      c)))) | 0;
    t1 =
      (h +
      (((e >>>
      6) |
      (e <<
      26)) ^
      ((e >>>
      11) |
      (e <<
      21)) ^
      ((e >>>
      25) |
      (e <<
      7))) +
      (g ^
      (e &
      (f ^
      g))) +
      k[r +
      8]! +
      w8) | 0;
    d = (d + t1) | 0;
    h =
      (t1 +
      (((a >>>
      2) |
      (a <<
      30)) ^
      ((a >>>
      13) |
      (a <<
      19)) ^
      ((a >>>
      22) |
      (a <<
      10))) +
      ((a &
      b) |
      (c &
      (a |
      b)))) | 0;
    t1 =
      (g +
      (((d >>>
      6) |
      (d <<
      26)) ^
      ((d >>>
      11) |
      (d <<
      21)) ^
      ((d >>>
      25) |
      (d <<
      7))) +
      (f ^
      (d &
      (e ^
      f))) +
      k[r +
      9]! +
      w9) | 0;
    c = (c + t1) | 0;
    g =
      (t1 +
      (((h >>>
      2) |
      (h <<
      30)) ^
      ((h >>>
      13) |
      (h <<
      19)) ^
      ((h >>>
      22) |
      (h <<
      10))) +
      ((h &
      a) |
      (b &
      (h |
      a)))) | 0;
    t1 =
      (f +
      (((c >>>
      6) |
      (c <<
      26)) ^
      ((c >>>
      11) |
      (c <<
      21)) ^
      ((c >>>
      25) |
      (c <<
      7))) +
      (e ^
      (c &
      (d ^
      e))) +
      k[r +
      10]! +
      w10) | 0;
    b = (b + t1) | 0;
    f =
      (t1 +
      (((g >>>
      2) |
      (g <<
      30)) ^
      ((g >>>
      13) |
      (g <<
      19)) ^
      ((g >>>
      22) |
      (g <<
      10))) +
      ((g &
      h) |
      (a &
      (g |
      h)))) | 0;
    t1 =
      (e +
      (((b >>>
      6) |
      (b <<
      26)) ^
      ((b >>>
      11) |
      (b <<
      21)) ^
      ((b >>>
      25) |
      (b <<
      7))) +
      (d ^
      (b &
      (c ^
      d))) +
      k[r +
      11]! +
      w11) | 0;
    a = (a + t1) | 0;
    e =
      (t1 +
      (((f >>>
      2) |
      (f <<
      30)) ^
      ((f >>>
      13) |
      (f <<
      19)) ^
      ((f >>>
      22) |
      (f <<
      10))) +
      ((f &
      g) |
      (h &
      (f |
      g)))) | 0;
    t1 =
      (d +
      (((a >>>
      6) |
      (a <<
      26)) ^
      ((a >>>
      11) |
      (a <<
      21)) ^
      ((a >>>
      25) |
      (a <<
      7))) +
      (c ^
      (a &
      (b ^
      c))) +
      k[r +
      12]! +
      w12) | 0;
    h = (h + t1) | 0;
    d =
      (t1 +
      (((e >>>
      2) |
      (e <<
      30)) ^
      ((e >>>
      13) |
      (e <<
      19)) ^
      ((e >>>
      22) |
      (e <<
      10))) +
      ((e &
      f) |
      (g &
      (e |
      f)))) | 0;
    t1 =
      (c +
      (((h >>>
      6) |
      (h <<
      26)) ^
      ((h >>>
      11) |
      (h <<
      21)) ^
      ((h >>>
      25) |
      (h <<
      7))) +
      (b ^
      (h &
      (a ^
      b))) +
      k[r +
      13]! +
      w13) | 0;
    g = (g + t1) | 0;
    c =
      (t1 +
      (((d >>>
      2) |
      (d <<
      30)) ^
      ((d >>>
      13) |
      (d <<
      19)) ^
      ((d >>>
      22) |
      (d <<
      10))) +
      ((d &
      e) |
      (f &
      (d |
      e)))) | 0;
    t1 =
      (b +
      (((g >>>
      6) |
      (g <<
      26)) ^
      ((g >>>
      11) |
      (g <<
      21)) ^
      ((g >>>
      25) |
      (g <<
      7))) +
      (a ^
      (g &
      (h ^
      a))) +
      k[r +
      14]! +
      w14) | 0;
    f = (f + t1) | 0;
    b =
      (t1 +
      (((c >>>
      2) |
      (c <<
      30)) ^
      ((c >>>
      13) |
      (c <<
      19)) ^
      ((c >>>
      22) |
      (c <<
      10))) +
      ((c &
      d) |
      (e &
      (c |
      d)))) | 0;
    t1 =
      (a +
      (((f >>>
      6) |
      (f <<
      26)) ^
      ((f >>>
      11) |
      (f <<
      21)) ^
      ((f >>>
      25) |
      (f <<
      7))) +
      (h ^
      (f &
      (g ^
      h))) +
      k[r +
      15]! +
      w15) | 0;
    e = (e + t1) | 0;
    a =
      (t1 +
      (((b >>>
      2) |
      (b <<
      30)) ^
      ((b >>>
      13) |
      (b <<
      19)) ^
      ((b >>>
      22) |
      (b <<
      10))) +
      ((b &
      c) |
      (d &
      (b |
      c)))) | 0;
  }
  state[0] = (state[0]! + a) | 0;
  state[1] = (state[1]! + b) | 0;
  state[2] = (state[2]! + c) | 0;
  state[3] = (state[3]! + d) | 0;
  state[4] = (state[4]! + e) | 0;
  state[5] = (state[5]! + f) | 0;
  state[6] = (state[6]! + g) | 0;
  state[7] = (state[7]! + h) | 0;
}
