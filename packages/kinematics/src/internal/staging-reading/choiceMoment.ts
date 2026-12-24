import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { findMoment } from "./findMoment";

/**
 * Number of the moment of a choice: its own one when a condition decides it, else the one that
 * the author names.
 *
 * @returns -1 when it was not found, with the fault in the report.
 */
export function choiceMoment(reading: IReading, entry: IReadingEntry): number {
  return findMoment(
    reading,
    entry,
    { type: "edge", statement: entry.node.id, side: "begin" },
    entry.segments,
  );
}
