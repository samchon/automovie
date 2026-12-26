import { pcg3d } from "./pcg3d";

/**
 * 32-bit golden-ratio fractional constant `floor(2^32 / phi) = 0x9e3779b9`, used as the
 * fixed domain-separation salt word when keying `pcg3d` from `(seed, salt)`.
 *
 * @reference Knuth, *The Art of Computer Programming*, Vol. 3, §6.4 (Fibonacci hashing)
 */
const GOLDEN_RATIO_32: number = 0x9e3779b9;

/**
 * Hash a 3D integer lattice coordinate `(i, j, k)` keyed by `(seed, salt)` via two rounds of
 * {@link pcg3d}.
 *
 * @reference [Jarzynski & Olano 2020, Hash Functions for GPU Rendering](https://www.jcgt.org/published/0009/03/02/)
 */
/**
 * Hash a seed, salt and three integer lattice coordinates to three unsigned
 * 32-bit words via {@link pcg3d}.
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
  const key: [number, number, number] = pcg3d(seed, salt, GOLDEN_RATIO_32);
  return pcg3d((i ^ key[0]) >>> 0, (j ^ key[1]) >>> 0, (k ^ key[2]) >>> 0);
}
