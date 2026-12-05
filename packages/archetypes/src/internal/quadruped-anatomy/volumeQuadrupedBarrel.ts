import type { IQuadrupedBarrelSection } from "./IQuadrupedBarrelSection";

/**
 * The solid's volume: the elliptic cylinder and the two half-ellipsoid ends.
 *
 * @param section The section.
 * @param length The axis's length between the ends' centres, metres.
 * @returns Cubic metres.
 */
export function volumeQuadrupedBarrel(section: IQuadrupedBarrelSection, length: number): number {
  const area: number = Math.PI * section.halfWidth * section.halfDepth;
  return area * length + (4 / 3) * area * section.halfDepth;
}
