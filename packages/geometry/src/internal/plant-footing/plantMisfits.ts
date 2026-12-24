import type { IAutoMoviePlantingFooting } from "@automovie/interface";

import type { IPlantMisfit } from "./IPlantMisfit";

/**
 * Degrees or metres that a sum of a few double-precision numbers may be off, so that a
 * plant on a bound stands. Nobody sees it.
 */
const ROUNDING = 1e-9;

/** Measure a place against a footing. What is not known of the place is not judged. */
export function plantMisfits(
  footing: IAutoMoviePlantingFooting,
  place: {
    /** Angle of the carrying face from level, degrees. */
    slope: number | null;
    /** Water over the foot, metres. */
    depth: number | null;
    /** Height of this plant over that of its form. */
    size: number;
  },
): IPlantMisfit[] {
  const { slope, depth, dry } = footing;
  return [
    ...judge("slope", place.slope, slope, "degrees of slope"),
    ...judge("depth", place.depth, depth, "m of water"),
    ...judge("dry", place.depth, dry === undefined ? undefined : { least: 0, most: dry * place.size },
      "m of water under its dry part"),
  ];
}

function judge(
  measure: IPlantMisfit["measure"], measured: number | null, range: IAutoMoviePlantingFooting.IRange | undefined, unit: string,
): IPlantMisfit[] {
  if (measured === null || range === undefined) return [];
  const least: number = Math.min(range.least, range.most);
  const most: number = Math.max(range.least, range.most);
  const excess: number = Math.max(least - measured, measured - most);
  if (excess <= ROUNDING) return [];
  return [{ measure, measured, excess, reason: `needs ${short(least)} to ${short(most)} ${unit}, not ${short(measured)}` }];
}

function short(value: number): string {
  return String(Number(value.toPrecision(6)));
}
