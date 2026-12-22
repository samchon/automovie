/**
 * Side of a central part that wavers by a millimetre and a half.
 *
 * @reference HumanGenProc crates/body-render/src/pages/head_hair.rs at 63a1591e
 *   (MIT), `split` and `curl` in `grow`.
 *
 * @param x Follicle forward of the centre of the head, metres.
 * @param y Follicle over it.
 * @param z Follicle to its right.
 * @returns 1 to the right and -1 to the left.
 */
export function partHumanHair(x: number, y: number, z: number): number {
  return 1000 * z + 1.5 * Math.sin(130 * x + 70 * z + 110 * y) >= 0 ? 1 : -1;
}
