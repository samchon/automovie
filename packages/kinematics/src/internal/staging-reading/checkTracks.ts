import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieStagingGroup,
  IAutoMovieStagingStatement,
  IAutoMovieStagingTracks,
} from "@automovie/interface";

/** A bad shared clock drops only its tracks and leaves the explicit statements readable. */
export function checkTracks(
  group: IAutoMovieStagingGroup,
  { into, source }: IAutoMovieStagingTracks,
  report: Reading.IReadingReport,
  path: Reading.ReadingPath,
): boolean {
  const before: number = report.errors.length;
  if (
    !group.statements.some((one: IAutoMovieStagingStatement): boolean => one.type === "group" && one.id === into)
  )
    Reading.addFinding(report, {
      kind: "reference", segments: [...path, "into"], value: into, expected: "A child group",
      reason: "The tracks have no group to hold them.", fix: "Name a child group of this statement.",
    });
  if (source.type === "samples") {
    Reading.checkRising(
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
        Reading.checkRising(
          report,
          [...path, "source", "reads", index, "rows"],
          "number",
          rows.map((one: IAutoMovieStagingTracks.IRow): number => one.number),
          1,
        );
      },
    );
  } else {
    Reading.checkNumber(report, [...path, "source", "change"], source.change, {
      above: 0,
      unit: "s",
    });
    source.cues.forEach((
      { begin, end, shape, share }: IAutoMovieStagingTracks.ICue,
      index: number,
    ): void => {
      const at: Reading.ReadingPath = [...path, "source", "cues", index];
      Reading.checkNumber(report, [...at, "begin"], begin, { least: source.cues[index - 1]?.end ?? 0, unit: "s" });
      Reading.checkNumber(report, [...at, "end"], end, { least: begin, unit: "s" });
      Reading.checkNumber(report, [...at, "share"], share, { least: 0, most: 1 });
      if (!Object.hasOwn(source.shapes, shape))
        Reading.addFinding(report, {
          kind: "reference", segments: [...at, "shape"], value: shape, expected: "A named change",
          reason: "The interval names an unknown change.", fix: "Choose a name from shapes.",
        });
    });
  }
  return report.errors.length === before;
}
