import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieStagingRun } from "@automovie/interface";

/** Apply the same generation guards when locating a run in the original declaration. */
export function acceptsRun(
  run: IAutoMovieStagingRun,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport = AutoMovieGeometryRigReadingOperations.openReport("run"),
  path: AutoMovieGeometryRigReadingOperations.ReadingPath = [],
): boolean {
  const { ramp } = run;
  const before: number = report.errors.length;
  if (ramp !== undefined)
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...path, "ramp", "share"], ramp.share, { above: 0, below: 0.5 });
  if (typeof run.duration === "number")
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...path, "duration"], run.duration, { above: 0, unit: "s" });
  if (typeof ramp?.seconds === "number")
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...path, "ramp", "seconds"], ramp.seconds, { above: 0, unit: "s" });
  return report.errors.length === before;
}
