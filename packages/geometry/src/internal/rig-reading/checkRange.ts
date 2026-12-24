import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";

/** Test whether the least value of a range is no greater than its greatest one. */
export function checkRange(
  report: IReadingReport,
  segments: ReadingPath,
  { least, most }: { readonly least: number; readonly most: number },
): boolean {
  if (least <= most) return true;
  addFinding(report, {
    kind: "range",
    segments: [...segments, "least"],
    value: least,
    expected: `At most ${most}, the greatest value`,
    reason: `The range begins at ${least} and ends at ${most}.`,
    fix: "Exchange both bounds or state another one.",
    feasible: { kind: "range", minimum: null, maximum: most, unit: "" },
  });
  return false;
}
