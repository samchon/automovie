import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { IReading } from "./IReading";

/** A group of a choice that was read as if it had been taken. */
export interface IReadingTrial {
  /**
   * The reading with this group in it. What the group adds stands behind everything else, so
   * the numbers of all other statements and moments stay.
   */
  readonly reading: IReading;

  /** The statements of the group. */
  readonly statements: readonly IAutoMovieResolvedStatement[];
}
