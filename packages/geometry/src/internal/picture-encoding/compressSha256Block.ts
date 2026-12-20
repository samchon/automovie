import { SHA256_ROUND_CONSTANTS } from "./SHA256_ROUND_CONSTANTS";
import { rotateRight32 as rotate } from "./rotateRight32";

/**
 * Run the 64 SHA-256 rounds over the 64-byte block at `offset`, updating
 * `state` (FIPS 180-4 section 6.2.2).
 */
export function compressSha256Block(
  state: Uint32Array,
  schedule: Uint32Array,
  bytes: DataView,
  offset: number,
): void {
  for (let word: number = 0; word < 16; ++word)
    schedule[word] = bytes.getUint32(offset + word * 4);
  for (let word: number = 16; word < 64; ++word) {
    const previous: number = schedule[word - 15]!;
    const ahead: number = schedule[word - 2]!;
    const s0: number =
      rotate(previous, 7) ^ rotate(previous, 18) ^ (previous >>> 3);
    const s1: number = rotate(ahead, 17) ^ rotate(ahead, 19) ^ (ahead >>> 10);
    schedule[word] = schedule[word - 16]! + s0 + schedule[word - 7]! + s1;
  }
  let a: number = state[0]!;
  let b: number = state[1]!;
  let c: number = state[2]!;
  let d: number = state[3]!;
  let e: number = state[4]!;
  let f: number = state[5]!;
  let g: number = state[6]!;
  let h: number = state[7]!;
  for (let round: number = 0; round < 64; ++round) {
    const s1: number = rotate(e, 6) ^ rotate(e, 11) ^ rotate(e, 25);
    const choose: number = (e & f) ^ (~e & g);
    const temp1: number =
      (h +
        s1 +
        choose +
        SHA256_ROUND_CONSTANTS[round]! +
        schedule[round]!) >>>
        0;
    const s0: number = rotate(a, 2) ^ rotate(a, 13) ^ rotate(a, 22);
    const majority: number = (a & b) ^ (a & c) ^ (b & c);
    const temp2: number = (s0 + majority) >>> 0;
    h = g;
    g = f;
    f = e;
    e = (d + temp1) >>> 0;
    d = c;
    c = b;
    b = a;
    a = (temp1 + temp2) >>> 0;
  }
  state[0] = state[0]! + a;
  state[1] = state[1]! + b;
  state[2] = state[2]! + c;
  state[3] = state[3]! + d;
  state[4] = state[4]! + e;
  state[5] = state[5]! + f;
  state[6] = state[6]! + g;
  state[7] = state[7]! + h;
}
