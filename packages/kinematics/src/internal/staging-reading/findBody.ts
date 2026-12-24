import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";

/** Find the number of a body, -1 with the fault in the report. */
export function findBody(
  report: Reading.IReadingReport,
  bodies: ReadonlyMap<string, number>,
  segments: Reading.ReadingPath,
  name: string,
): number {
  const body: number | undefined = bodies.get(name);
  if (body === undefined)
    Reading.refuseName(report, segments, name, "a body", bodies.keys());
  return body ?? -1;
}
