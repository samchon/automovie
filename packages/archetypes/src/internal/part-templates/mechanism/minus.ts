import { difference } from "../../authored-measures/difference";
import type { PartMeasure } from "./PartMeasure";

/** One authored measure less others of its unit, kept as a relation where one of them is drawn. */
export function minus(whole: PartMeasure, ...parts: readonly PartMeasure[]): PartMeasure {
  return parts.reduce(
    (rest: PartMeasure, part: PartMeasure): PartMeasure =>
      typeof rest === "number" && typeof part === "number"
        ? rest - part
        : part === 0
          ? rest
          : difference(rest, part),
    whole,
  );
}
