import type { IQuadrupedBarrelSection } from "./IQuadrupedBarrelSection";

/**
 * The section grown by a length on both semi-axes, as a breath swells the
 * barrel.
 *
 * @param section The section.
 * @param by The growth, metres.
 * @returns The grown section.
 */
export function grownQuadrupedBarrel(
  section: IQuadrupedBarrelSection,
  by: number,
): IQuadrupedBarrelSection {
  return {
    halfWidth: section.halfWidth + by,
    halfDepth: section.halfDepth + by,
  };
}
