import type { IAutoMovieInstantReference } from "./IAutoMovieInstantReference";

/**
 * Half-open time `[from, to)` between two moments.
 *
 * At a common moment of two intervals the later one holds. A reader who asks
 * for the left side still gets the earlier one.
 */
export interface IAutoMovieStagingInterval {
  /** The variant. */
  readonly type: "interval";

  /** The first moment, included. */
  readonly from: IAutoMovieInstantReference;

  /**
   * The moment it ends, excluded. `null` lasts to the end of the staging, and so
   * does a moment that never comes.
   */
  readonly to: IAutoMovieInstantReference | null;
}
