import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieStagingGroup,
  IAutoMovieStagingStatement,
  IAutoMovieStagingTracks,
} from "@automovie/interface";

/** A bad shared clock drops only its tracks and leaves the explicit statements readable. */
export function checkTracks(
  group: IAutoMovieStagingGroup,
  { into, source }: IAutoMovieStagingTracks,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  path: AutoMovieGeometryRigReadingOperations.ReadingPath,
): boolean {
  const before: number = report.errors.length;
  if (
    !group.statements.some((one: IAutoMovieStagingStatement): boolean => one.type === "group" && one.id === into)
  )
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "reference", segments: [...path, "into"], value: into, expected: "A child group",
      reason: "The tracks have no group to hold them.", fix: "Name a child group of this statement.",
    });
  if (source.type === "samples") {
    AutoMovieGeometryRigReadingOperations.checkRising(
      report,
      [...path, "source", "samples"],
      "second",
      source.samples.map(
        (one: IAutoMovieStagingTracks.ISample): number => one.second,
      ),
      1,
    );
    source.reads.forEach(
      ({ rows }: IAutoMovieStagingTracks.IRead, index: number): void => {
        AutoMovieGeometryRigReadingOperations.checkRising(
          report,
          [...path, "source", "reads", index, "rows"],
          "number",
          rows.map((one: IAutoMovieStagingTracks.IRow): number => one.number),
          1,
        );
      },
    );
  } else {
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...path, "source", "change"], source.change, {
      above: 0,
      unit: "s",
    });
    source.cues.forEach((
      { begin, end, shape, share }: IAutoMovieStagingTracks.ICue,
      index: number,
    ): void => {
      const at: AutoMovieGeometryRigReadingOperations.ReadingPath = [...path, "source", "cues", index];
      AutoMovieGeometryRigReadingOperations.checkNumber(report, [...at, "begin"], begin, { least: source.cues[index - 1]?.end ?? 0, unit: "s" });
      AutoMovieGeometryRigReadingOperations.checkNumber(report, [...at, "end"], end, { least: begin, unit: "s" });
      AutoMovieGeometryRigReadingOperations.checkNumber(report, [...at, "share"], share, { least: 0, most: 1 });
      if (!Object.hasOwn(source.shapes, shape))
        AutoMovieGeometryRigReadingOperations.addFinding(report, {
          kind: "reference", segments: [...at, "shape"], value: shape, expected: "A named change",
          reason: "The interval names an unknown change.", fix: "Choose a name from shapes.",
        });
    });
  }
  return report.errors.length === before;
}
