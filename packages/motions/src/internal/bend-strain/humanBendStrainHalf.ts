import type { IHumanBendStrainHalfRange } from "./IHumanBendStrainHalfRange";

/**
 * Read half the clinical range in degrees for a moving joint axis.
 *
 * @param range The axis's range.
 *
 * @returns Half its width, or null.
 */
export function humanBendStrainHalf(
  range: IHumanBendStrainHalfRange | null,
): number | null {
  return range === null || range.max <= range.min
    ? null
    : (range.max - range.min) / 2;
}
