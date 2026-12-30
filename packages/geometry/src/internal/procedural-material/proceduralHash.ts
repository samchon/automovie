import { permutePcg3d } from "./permutePcg3d";
import { proceduralKey } from "./proceduralKey";

/**
 * Hash a seed, salt and three integer lattice coordinates to three unsigned
 * 32-bit words with two PCG3D permutations.
 *
 * Mixes `(seed, salt)` with the 32-bit golden-ratio constant
 * `0x9e3779b9 = floor(2^32 / phi)` (Knuth, TAOCP Vol. 3 §6.4) before hashing
 * the lattice cell coordinates.
 *
 * @reference [Jarzynski and Olano (2020), Hash Functions for GPU Rendering](https://jcgt.org/published/0009/03/02/): pcg3d keyed lattice hashing
 */
export function proceduralHash(
  seed: number,
  salt: number,
  i: number,
  j: number,
  k: number,
): [number, number, number] {
  const key: [number, number, number] = proceduralKey(seed, salt);
  permutePcg3d(i ^ key[0], j ^ key[1], k ^ key[2], key);
  return key;
}
