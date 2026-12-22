/**
 * UMA `EyeIrisMaterial.Hash`, wrapping 32-bit products as C# `unchecked`. See
 * `sampleHumanIris.ts` for the revision and licence text.
 *
 * @returns A share in `[0, 1]`.
 */
export function hashHumanIris(x: number, y: number, seed: number): number {
  let h: number =
    (Math.imul(x, 374761393) +
      Math.imul(y, 668265263) +
      Math.imul(seed, 1442695041)) >>>
      0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
