import { difference } from "../../authored-measures/difference";
import type { PartMeasure } from "./PartMeasure";

/** One authored measure less others of its unit. */
export function minus(whole: PartMeasure, ...parts: readonly PartMeasure[]): PartMeasure {
  return parts.reduce((left, right) => difference(left, right), whole);
}
