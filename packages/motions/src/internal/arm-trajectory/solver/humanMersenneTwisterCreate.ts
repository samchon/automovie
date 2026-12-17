import { HUMAN_MERSENNE_TWISTER_N } from "./HUMAN_MERSENNE_TWISTER_N";
import type { IHumanMersenneTwisterState } from "./IHumanMersenneTwisterState";

/**
 * A generator seeded with a word (`init_genrand`).
 * Parameter seed: The seed, a 32-bit unsigned integer.
 * Returns: The generator's state.
 */
export function humanMersenneTwisterCreate(
  seed: number,
): IHumanMersenneTwisterState {
  const words: Uint32Array = new Uint32Array(HUMAN_MERSENNE_TWISTER_N);
  words[0] = seed >>> 0;
  for (let i: number = 1; i < HUMAN_MERSENNE_TWISTER_N; ++i) {
    const previous: number = words[i - 1]! ^ (words[i - 1]! >>> 30);
    words[i] = (Math.imul(1812433253, previous) + i) >>> 0;
  }
  return { words, index: HUMAN_MERSENNE_TWISTER_N };
}
