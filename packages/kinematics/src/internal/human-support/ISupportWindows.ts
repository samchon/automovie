import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IBearing } from "./IBearing";

/** The bearings and flights of a supported body on the film's clock. */
export interface ISupportWindows {
  /** One for each unbroken contact, ordered by its start. */
  bearings: IBearing[];

  flights: readonly Reader.IAction["interval"][];

  /** The seconds at which a support comes or goes, both ends of the action included. */
  boundaries: readonly number[];
}
