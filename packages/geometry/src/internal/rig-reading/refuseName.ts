import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { describeUnknown } from "./describeUnknown";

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
  addFinding(report, describeUnknown(segments, name, what, known));
}
