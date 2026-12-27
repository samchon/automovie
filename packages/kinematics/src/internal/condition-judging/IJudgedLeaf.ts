import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { ILeafPart } from "./ILeafPart";

/** One leaf of a predicate, ready to be asked. */
export interface IJudgedLeaf {
  /** Number of its measure in the statement, or `null` when it measures nothing. */
  readonly measure: number | null;

  readonly unit: AutoMovieStagingUnit;

  /** How far beyond its bounds still counts, in its unit. */
  readonly tolerance: number;

  /** Place in the order of cost. A cheaper leaf is asked first. */
  readonly cost: number;

  /** Whether it follows a turn, so that it has to be asked from the begin on. */
  readonly follows: boolean;

  /** Bound it over an interval, halved until its answer is known. The parts leave no gap. */
  readonly ask: (interval: IAutoMovieMotionInterval) => readonly ILeafPart[];

  /** Readable stationary neighbours of a cubic miss in this clipped span. */
  readonly extrema?: (start: number, end: number) => readonly number[];

  /** Bound it over one span as it is. `before` is what is known of the span before it. */
  readonly enclose: (
    start: number,
    end: number,
    before: ILeafPart | null,
  ) => ILeafPart;
}
