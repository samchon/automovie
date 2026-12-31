import type { IAutoMovieWorkObserver } from "@automovie/interface";

import type { IMeasureSource } from "./IMeasureSource";

/**
 * Charge every span and second that is read of a measure, before it is read.
 *
 * Without an observer the measure itself is handed back.
 */
export function meterSource(
  source: IMeasureSource,
  work: IAutoMovieWorkObserver | undefined,
): IMeasureSource {
  if (!work) return source;
  return {
    ...source,
    enclose: (start, end, before) => {
      work.debit("operations");
      return source.enclose(start, end, before);
    },
    read: (second, side) => {
      work.debit("operations");
      return source.read(second, side);
    },
  };
}
