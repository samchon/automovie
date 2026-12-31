import type { IModelMeasure } from "./IModelMeasure";
import { meetingPoint } from "./meetingPoint";

/**
 * Settle the rounding of both ends of a range. A count ends at the whole number that the
 * error of its end reaches, and two ends that only rounding has crossed are one. Every
 * other end stays as it was calculated.
 */
export function closeModelRange(
  low: IModelMeasure, high: IModelMeasure, whole: boolean,
): { readonly minimum: number; readonly maximum: number } {
  if (whole) return { minimum: reachedWhole(low), maximum: reachedWhole(high) };
  const meeting: number | undefined =
    low.value > high.value ? meetingPoint(low, high) : undefined;
  return { minimum: meeting ?? low.value, maximum: meeting ?? high.value };
}

function reachedWhole({ value, error = 0 }: IModelMeasure): number {
  const nearest: number = Math.round(value);
  return Math.abs(nearest - value) <= error ? nearest : value;
}
