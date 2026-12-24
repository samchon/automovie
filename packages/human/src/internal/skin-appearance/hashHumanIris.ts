/**
 * Hash of a place on a lattice, with 32-bit products that wrap.
 *
 * @reference UMA at ec4f46de402122ff0f99d7c590dcf7082ccda016 (MIT),
 *   OverlayPainter/Plugins/EyeIrisGeneratorPlugin.cs,
 *   `EyeIrisMaterial.Hash`, ported; https://github.com/umasteeringgroup/UMA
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
