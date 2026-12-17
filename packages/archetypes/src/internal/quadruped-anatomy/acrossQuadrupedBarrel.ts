import type { IQuadrupedBarrelSection } from "./IQuadrupedBarrelSection";

/**
 * The half-width at a height above or below the axis, where a flap, a leather
 * or a shaft passes the flank.
 *
 * @param section The section.
 * @param rise The height from the axis, metres; either sign.
 * @returns The half-width there, zero beyond the back or the belly.
 */
export function acrossQuadrupedBarrel(
  section: IQuadrupedBarrelSection,
  rise: number,
): number {
  const share: number = rise / section.halfDepth;
  return share * share >= 1
    ? 0
    : section.halfWidth * Math.sqrt(1 - share * share);
}
