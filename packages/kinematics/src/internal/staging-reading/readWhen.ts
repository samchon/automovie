import type { IAutoMovieResolvedStatement, IAutoMovieStagingChoice, IAutoMovieStagingPredicate } from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingFinding } from "./IReadingFinding";
import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { readStatement } from "./readStatement";

/** Read when a group can be taken: a condition at the moment of the choice, with the names that the choice sees. */
export function readWhen(
  reading: IReading,
  choice: IReadingEntry,
  { id, location, at }: IAutoMovieStagingChoice,
  group: number,
  that: IAutoMovieStagingPredicate,
): IAutoMovieResolvedStatement | null {
  const report: IReadingReport = { producer: reading.report.producer, errors: [], warnings: [] };
  const segments: ReadingPath = [...choice.segments, "groups", group];
  const read: IAutoMovieResolvedStatement | null = readStatement({ ...reading, report }, {
    ...choice, node: { type: "condition", id, location, when: { type: "moment", at }, that }, segments, number: -1, moment: -1, inside: [], open: false,
  });
  reading.report.errors.push(...report.errors.map(place));
  reading.report.warnings.push(...report.warnings.map(place));
  return read;

  /** The author wrote no condition but a field of the group, so a fault is told there. */
  function place(finding: IReadingFinding): IReadingFinding {
    const [field, ...inner] = (finding.segments ?? []).slice(segments.length);
    if (field === "that") return { ...finding, segments: [...segments, "when", ...inner] };
    return field === "when" ? { ...finding, segments: [...choice.segments, ...inner] } : finding;
  }
}
