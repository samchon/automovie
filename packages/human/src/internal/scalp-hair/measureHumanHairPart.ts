/**
 * Signed distance from a central part that wavers by a millimetre and a half,
 * metres, positive on the right.
 *
 * @reference HumanGenProc crates/body-render/src/pages/head_hair.rs at 63a1591e
 *   (MIT), `split` and `curl` in `grow`.
 *
 * @param x Follicle forward of the centre of the head, metres.
 * @param y Follicle over it.
 * @param z Follicle to its right.
 */
export function measureHumanHairPart(x: number, y: number, z: number): number {
  return z + 0.0015 * Math.sin(130 * x + 70 * z + 110 * y);
}
