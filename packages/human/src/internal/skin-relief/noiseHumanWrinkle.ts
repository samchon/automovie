/**
 * Smooth one-dimensional value noise in `[0, 1]`.
 *
 * @reference UMA at ec4f46de402122ff0f99d7c590dcf7082ccda016 (MIT),
 *   Core/Editor/Scripts/Wrinkles/UMAWrinkleProceduralGenerator.cs, `Noise1`
 *   and `Hash`, ported; https://github.com/umasteeringgroup/UMA
 *
 * @param x Place, lattice cells.
 * @param seed Signed 32-bit seed.
 */
export function noiseHumanWrinkle(x: number, seed: number): number {
  const i: number = Math.floor(x);
  const f: number = x - i;
  const t: number = f * f * f * (f * (f * 6 - 15) + 10);
  return hash(i, seed) * (1 - t) + hash(i + 1, seed) * t;
}

function hash(x: number, seed: number): number {
  let h: number = (Math.imul(x, 374761393) + Math.imul(seed, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) & 0xffffff) / 16777215;
}
