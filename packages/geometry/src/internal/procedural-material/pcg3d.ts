import { permutePcg3d } from "./permutePcg3d";

/**
 * Hash three unsigned 32-bit coordinates with PCG3D.
 *
 * Uses the published LCG multiplier `1664525` and increment `1013904223`
 * followed by two coupled cross-channel multiply-add rounds and a 16-bit
 * xorshift as specified in Jarzynski and Olano's PCG3D hash.
 *
 * @reference [Jarzynski and Olano (2020), Hash Functions for GPU Rendering](https://jcgt.org/published/0009/03/02/): pcg3d 3D integer hash and LCG constants 1664525, 1013904223
 */
export function pcg3d(
  x: number,
  y: number,
  z: number,
): [number, number, number] {
  const words: [number, number, number] = [0, 0, 0];
  permutePcg3d(x, y, z, words);
  return words;
}
