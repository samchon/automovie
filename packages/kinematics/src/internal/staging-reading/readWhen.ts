import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieResolvedStatement,
  IAutoMovieStagingChoice,
  IAutoMovieStagingPredicate,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { readStatement } from "./readStatement";

/** Read when a group can be taken: a condition at the moment of the choice, with the names that the choice sees. */
export function readWhen(
  reading: IReading,
  choice: IReadingEntry,
  { id, location, at }: IAutoMovieStagingChoice,
  group: number,
  that: IAutoMovieStagingPredicate,
): IAutoMovieResolvedStatement | null {
  const report: Reading.IReadingReport = Reading.openReport(
    reading.report.producer,
  );
  const segments: Reading.ReadingPath = [...choice.segments, "groups", group];
  const read: IAutoMovieResolvedStatement | null = readStatement(
    { ...reading, report, resolvedEdges: undefined, cycleMembers: undefined },
    {
      ...choice,
      node: {
        type: "condition",
        id,
        location,
        when: { type: "moment", at },
        that,
      },
      segments,
      number: -1,
      moment: -1,
      inside: [],
      open: false,
    },
  );
  for (const kind of ["errors", "told", "warnings"] as const)
    for (const finding of report[kind]) {
      const placed: Reading.IReadingFinding = {
        ...finding,
        segments: place(finding.segments),
      };
      reading.report[kind].push(placed);
      const remedy: Reading.IReadingRemedy | undefined = report.remedies.get(
        finding,
      );
      if (remedy !== undefined)
        reading.report.remedies.set(placed, { ...remedy, at: place(remedy.at) });
    }
  return read;

  /** The author wrote no condition but a field of the group, so a fault is told there. */
  function place(own: Reading.ReadingPath): Reading.ReadingPath {
    const [field, ...inner] = own.slice(segments.length);
    if (field === "that") return [...segments, "when", ...inner];
    return field === "when" ? [...choice.segments, ...inner] : own;
  }
}
