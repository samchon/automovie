import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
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
  const report: AutoMovieGeometryRigReadingOperations.IReadingReport = AutoMovieGeometryRigReadingOperations.openReport(
    reading.report.producer,
  );
  const segments: AutoMovieGeometryRigReadingOperations.ReadingPath = [...choice.segments, "groups", group];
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
      const placed: AutoMovieGeometryRigReadingOperations.IReadingFinding = {
        ...finding,
        segments: place(finding.segments),
      };
      reading.report[kind].push(placed);
      const remedy: AutoMovieGeometryRigReadingOperations.IReadingRemedy | undefined = report.remedies.get(
        finding,
      );
      if (remedy !== undefined)
        reading.report.remedies.set(placed, { ...remedy, at: place(remedy.at) });
    }
  return read;

  /** The author wrote no condition but a field of the group, so a fault is told there. */
  function place(own: AutoMovieGeometryRigReadingOperations.ReadingPath): AutoMovieGeometryRigReadingOperations.ReadingPath {
    const [field, ...inner] = own.slice(segments.length);
    if (field === "that") return [...segments, "when", ...inner];
    return field === "when" ? [...choice.segments, ...inner] : own;
  }
}
