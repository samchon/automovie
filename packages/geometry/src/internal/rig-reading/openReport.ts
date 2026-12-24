import type { IReadingReport } from "./IReadingReport";

/** A report in which nothing was found yet. */
export function openReport(producer: string = ""): IReadingReport {
  return { producer, errors: [], told: [], warnings: [], remedies: new Map() };
}
