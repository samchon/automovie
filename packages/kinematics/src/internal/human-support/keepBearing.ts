import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { ISupportInput } from "./ISupportInput";

/** Carry the bearings that a body enters with through an action that moves one leg, except that leg's own. */
export function keepBearing({ entry, end, row: { action, interval } }: ISupportInput, moved: Reader.IContact["part"]): Reader.IContact[] {
  return entry.filter(({ part, counterpart }: Reader.IContact): boolean => part !== moved && counterpart === null)
    .map((contact: Reader.IContact): Reader.IContact => ({ ...contact, action, start: interval.start, end }));
}
