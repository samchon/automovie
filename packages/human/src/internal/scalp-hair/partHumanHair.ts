import { measureHumanHairPart } from "./measureHumanHairPart";

/**
 * Side of a central part.
 *
 * @reference HumanGenProc at 63a1591e (MIT),
 *   crates/body-render/src/pages/head_hair.rs, `split` in `grow`: hair leaves
 *   the middle to its own side along a wavering line. It passes from one side to
 *   the other over 6 mm, where this gives the side alone;
 *   https://github.com/SamG-Coder/HumanGenProc
 *
 * @param x Follicle forward of the centre of the head, metres.
 * @param y Follicle over it.
 * @param z Follicle to its right.
 * @returns 1 to the right and -1 to the left.
 */
export function partHumanHair(x: number, y: number, z: number): number {
  return measureHumanHairPart(x, y, z) >= 0 ? 1 : -1;
}
