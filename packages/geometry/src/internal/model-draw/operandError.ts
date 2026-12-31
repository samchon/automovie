import type { IModelMeasure } from "./IModelMeasure";

/**
 * Rounding error of a measure that enters arithmetic or a comparison.
 *
 * A stated number is a decimal, which its binary form meets to half a unit in the last place.
 */
export function operandError(measure: IModelMeasure): number {
  if (measure.error !== undefined && measure.error > 0) return measure.error;
  return Number.isSafeInteger(measure.value) ? 0 : (Number.EPSILON / 2) * Math.abs(measure.value);
}
