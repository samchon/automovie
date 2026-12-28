import { sum } from "../../authored-measures/sum";
import type { PartMeasure } from "./PartMeasure";

/** The sum of authored measures of one unit, kept as a relation where one of them is drawn. */
export function plus(...terms: readonly PartMeasure[]): PartMeasure {
  return terms.reduce(
    (total: PartMeasure, term: PartMeasure): PartMeasure =>
      typeof total === "number" && typeof term === "number"
        ? total + term
        : total === 0
          ? term
          : term === 0
            ? total
            : sum(total, term),
    0,
  );
}
