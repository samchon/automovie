/**
 * Three-dimensional 32-bit PCG integer permutation (`pcg3d`).
 *
 * Uses the published 32-bit LCG multiplier `1664525` (`0x0019660d`) and increment
 * `1013904223` (`0x3c6ef35f`) from Press et al., *Numerical Recipes*, followed by two
 * cross-coupled multiply-add rounds split by a 16-bit half-word xorshift, exactly as
 * defined in Jarzynski & Olano 2020 (Listing 1). Applies to all 32-bit integer inputs.
 *
 * @reference [Jarzynski & Olano 2020, Hash Functions for GPU Rendering](https://www.jcgt.org/published/0009/03/02/)
 */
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
  let a: number = (Math.imul(x >>> 0, 1664525) + 1013904223) >>> 0;
  let b: number = (Math.imul(y >>> 0, 1664525) + 1013904223) >>> 0;
  let c: number = (Math.imul(z >>> 0, 1664525) + 1013904223) >>> 0;
  a = (a + Math.imul(b, c)) >>> 0;
  b = (b + Math.imul(c, a)) >>> 0;
  c = (c + Math.imul(a, b)) >>> 0;
  a = (a ^ (a >>> 16)) >>> 0;
  b = (b ^ (b >>> 16)) >>> 0;
  c = (c ^ (c >>> 16)) >>> 0;
  a = (a + Math.imul(b, c)) >>> 0;
  b = (b + Math.imul(c, a)) >>> 0;
  c = (c + Math.imul(a, b)) >>> 0;
  return [a, b, c];
}
