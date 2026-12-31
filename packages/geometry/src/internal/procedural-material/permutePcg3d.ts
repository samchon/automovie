/**
 * Return the first PCG3D word and write the full permutation if requested.
 *
 * In each round later channels read the updated earlier channels. Only the
 * last two products are independent of the first output.
 *
 * @reference [Jarzynski and Olano, Hash Functions for GPU Rendering](https://jcgt.org/published/0009/03/02/), PCG3D
 */
export function permutePcg3d(
  x: number,
  y: number,
  z: number,
  words?: [number, number, number],
): number {
  let a: number = (Math.imul(x, 1664525) + 1013904223) >>> 0;
  let b: number = (Math.imul(y, 1664525) + 1013904223) >>> 0;
  let c: number = (Math.imul(z, 1664525) + 1013904223) >>> 0;
  a = (a + Math.imul(b, c)) >>> 0;
  b = (b + Math.imul(c, a)) >>> 0;
  c = (c + Math.imul(a, b)) >>> 0;
  a ^= a >>> 16;
  b ^= b >>> 16;
  c ^= c >>> 16;
  a = (a + Math.imul(b, c)) >>> 0;
  if (words !== undefined) {
    words[0] = a;
    words[1] = (b + Math.imul(c, a)) >>> 0;
    words[2] = (c + Math.imul(a, words[1])) >>> 0;
  }
  return a;
}
