import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";

/**
 * Report a name that names nothing here.
 *
 * @param what What the name should name, such as "a link".
 * @param known The names that exist.
 */
export function refuseName(
  report: IReadingReport,
  segments: ReadingPath,
  name: string,
  what: string,
  known: Iterable<string>,
): void {
  addFinding(report, {
    kind: "reference",
    segments,
    value: name,
    expected: `The id of ${what}`,
    reason: `"${name}" names no such part: ${what} is needed here.`,
    fix: "Name one of the existing parts, or declare this one.",
    feasible: { kind: "alternatives", values: Array.from(known) },
  });
}
