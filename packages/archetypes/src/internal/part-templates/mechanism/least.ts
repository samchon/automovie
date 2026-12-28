import type { PartMeasure } from "./PartMeasure";

/** The lesser of two measures, kept as a relation where one of them is drawn. */
export function least(left: PartMeasure, right: PartMeasure): PartMeasure {
  return typeof left === "number" && typeof right === "number"
    ? Math.min(left, right)
    : { operator: "min", left, right };
}
