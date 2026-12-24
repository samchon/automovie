/**
 * Signed distance from a central part that wavers by a millimetre and a half,
 * metres, positive on the right.
 *
 * @reference HumanGenProc at 63a1591e (MIT),
 *   crates/body-render/src/pages/head_hair.rs, `split` and `curl` in `grow`: the
 *   line of the part wavers by 1.5 mm; https://github.com/SamG-Coder/HumanGenProc
 *
 * @param x Follicle forward of the centre of the head, metres.
 * @param y Follicle over it.
 * @param z Follicle to its right.
 */
export function measureHumanHairPart(x: number, y: number, z: number): number {
  return z + 0.0015 * Math.sin(130 * x + 70 * z + 110 * y);
}
