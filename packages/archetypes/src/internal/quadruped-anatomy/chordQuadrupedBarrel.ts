import type { IQuadrupedBarrelSection } from "./IQuadrupedBarrelSection";

/**
 * The half-depth at a lateral offset, where a limb's sagittal plane cuts the
 * barrel.
 *
 * @param section The section.
 * @param lateral The offset from the median plane, metres; either sign.
 * @returns The half-depth there, zero beyond either flank.
 */
export function chordQuadrupedBarrel(
  section: IQuadrupedBarrelSection,
  lateral: number,
): number {
  const share: number = lateral / section.halfWidth;
  return share * share >= 1
    ? 0
    : section.halfDepth * Math.sqrt(1 - share * share);
}
