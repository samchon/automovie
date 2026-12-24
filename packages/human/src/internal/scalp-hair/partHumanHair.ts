import { measureHumanHairPart } from "./measureHumanHairPart";

/**
 * Side of a central part.
 *
 * @param x Follicle forward of the centre of the head, metres.
 * @param y Follicle over it.
 * @param z Follicle to its right.
 * @returns 1 to the right and -1 to the left.
 */
export function partHumanHair(x: number, y: number, z: number): number {
  return measureHumanHairPart(x, y, z) >= 0 ? 1 : -1;
}
