import type { IHumanBendStrainHalfRange } from "./IHumanBendStrainHalfRange";

/*
 * Half the width of a range, degrees, or null for an axis that does not move.
 * Parameter range: The axis's range.
 * Returns: Half its width, or null.
 */
export function humanBendStrainHalf(range: IHumanBendStrainHalfRange | null): number | null {
  return range === null || range.max <= range.min
    ? null
    : (range.max - range.min) / 2;
}
