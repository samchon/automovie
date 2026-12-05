import type { IAutoMovieScheduleEntry } from "@automovie/interface";

/**
 * The timing and event ledger, excluding opaque schedule state.
 */
export function timing(entry: IAutoMovieScheduleEntry): unknown {
  return [
    entry.index,
    entry.start,
    entry.end,
    entry.contact,
    entry.events,
    entry.cut,
    entry.interruptedBy,
  ];
}
