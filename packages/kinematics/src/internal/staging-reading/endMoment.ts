import type { IAutoMovieInstantReference } from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { findMoment } from "./findMoment";

/**
 * Find the moment at which a staging ends. No statement names it, so its reader stands outside
 * every group, from the begin on, and belongs to no body.
 *
 * @returns -1 when it was not found, with the fault in the report.
 */
export function endMoment(
  reading: IReading,
  end: IAutoMovieInstantReference,
): number {
  const reader: IReadingEntry = {
    node: { type: "instant", id: "end" },
    segments: [],
    address: { path: [], passes: [] },
    scope: reading.top,
    phase: 0,
    symmetries: [],
    number: -1,
    moment: 0,
    inside: [],
    open: false,
    cycle: null,
  };
  return findMoment(reading, reader, end, ["end"]);
}
