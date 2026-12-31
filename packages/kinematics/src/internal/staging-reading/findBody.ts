import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

/** Find the number of a body, -1 with the fault in the report. */
export function findBody(
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  bodies: ReadonlyMap<string, number>,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  name: string,
): number {
  const body: number | undefined = bodies.get(name);
  if (body === undefined)
    AutoMovieGeometryRigReadingOperations.refuseName(report, segments, name, "a body", bodies.keys());
  return body ?? -1;
}
