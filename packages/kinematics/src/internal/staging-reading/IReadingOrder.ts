import type { IReading } from "./IReading";

/** What the text alone tells about the order of the moments, before any number is computed. */
export interface IReadingOrder {
  /** A reading of its own with those bounds. It shares the listed moments and no other. */
  readonly reading: IReading;

  /** The least seconds from a moment to every other one, for each moment that was asked about. */
  readonly distances: Map<number, {
    readonly values: Float64Array;
    readonly extra: number[];
    readonly settled: boolean;
    durationCount: number;
  }>;

  /** Cached prepared SCC graph for `(moments.length, durations.length)`. */
  prepared?: {
    readonly momentCount: number;
    readonly durationCount: number;
    readonly run: (source: number, unsettled: () => void) => Float64Array;
  };
}
