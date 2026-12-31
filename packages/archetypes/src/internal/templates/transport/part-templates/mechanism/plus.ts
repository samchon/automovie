import { sum } from "../../authored-measures/sum";
import type { PartMeasure } from "./PartMeasure";

/** The sum of authored measures of one unit. */
export function plus(...terms: readonly PartMeasure[]): PartMeasure {
  return terms.length === 0 ? 0 : terms.reduce((left, right) => sum(left, right));
}
