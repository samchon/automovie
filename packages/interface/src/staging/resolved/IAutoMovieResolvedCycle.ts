import type { IAutoMovieStagingAddress } from "../report/IAutoMovieStagingAddress";

/** A cycle whose number of passes only its times can tell. */
export interface IAutoMovieResolvedCycle {
  /** The cycle. */
  readonly address: IAutoMovieStagingAddress;

  /** Number of the moment at which it stops. */
  readonly until: number;

  /** Passes that were unrolled, as many as its bounds can need. */
  readonly passes: number;

  /** Numbers of the moments at which each pass begins, one more than passes. */
  readonly begins: Int32Array;
}
