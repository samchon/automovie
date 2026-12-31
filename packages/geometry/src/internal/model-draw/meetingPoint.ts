import type { IModelMeasure } from "./IModelMeasure";

/**
 * The one value of a range whose ends only rounding has crossed, or nothing where the ends
 * miss each other. An exact end stays where it is.
 */
export function meetingPoint(low: IModelMeasure, high: IModelMeasure): number | undefined {
  const left: number = Math.max(high.value, low.value - (low.error ?? 0));
  const right: number = Math.min(low.value, high.value + (high.error ?? 0));
  return left <= right ? left + (right - left) / 2 : undefined;
}
