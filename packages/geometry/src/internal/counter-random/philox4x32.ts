import { multiplyUint32 } from "./multiplyUint32";

/**
 * Produce a Philox4x32-10 block from four counter words and two key words.
 *
 * Uses the published 10-round Philox4x32 constants: Weyl key bumps
 * `0x9e3779b9` and `0xbb67ae85` and multipliers `0xd2511f53` and `0xcd9e8d57`.
 * Supply the counter least-significant word first. Each input word is
 * converted to an unsigned 32-bit integer. The returned four words depend
 * only on the supplied counter and key.
 *
 * @reference Salmon, Moraes, Dror & Shaw (SC11, 2011), "Parallel Random
 *   Numbers: As Easy as 1, 2, 3": Philox4x32-10 round constants
 */
export function philox4x32(
  counter: readonly [number, number, number, number],
  key: readonly [number, number],
): [number, number, number, number] {
  let [c0, c1, c2, c3]: [number, number, number, number] = [
    counter[0] >>> 0,
    counter[1] >>> 0,
    counter[2] >>> 0,
    counter[3] >>> 0,
  ];
  let k0: number = key[0] >>> 0;
  let k1: number = key[1] >>> 0;
  for (let round: number = 0; round < 10; round++) {
    if (round > 0) {
      k0 = (k0 + 0x9e3779b9) >>> 0;
      k1 = (k1 + 0xbb67ae85) >>> 0;
    }
    const [hi0, lo0]: [number, number] = multiplyUint32(0xd2511f53, c0);
    const [hi1, lo1]: [number, number] = multiplyUint32(0xcd9e8d57, c2);
    [c0, c1, c2, c3] = [(hi1 ^ c1 ^ k0) >>> 0, lo1, (hi0 ^ c3 ^ k1) >>> 0, lo0];
  }
  return [c0, c1, c2, c3];
}
