import type { PartMeasure } from "./PartMeasure";

/** The lesser of two measures. */
export function least(left: PartMeasure, right: PartMeasure): PartMeasure {
  return { operator: "min", left, right };
}
