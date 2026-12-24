import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { refuseName } from "./refuseName";

/** Find the number of a body, -1 with the fault in the report. */
export function findBody(
  report: IReadingReport,
  bodies: ReadonlyMap<string, number>,
  segments: ReadingPath,
  name: string,
): number {
  const body: number | undefined = bodies.get(name);
  if (body === undefined)
    refuseName(report, segments, name, "a body", bodies.keys());
  return body ?? -1;
}
