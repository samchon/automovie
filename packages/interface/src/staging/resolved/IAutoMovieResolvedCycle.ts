import type { IAutoMovieStagingAddress } from "../report/IAutoMovieStagingAddress";

/**
 * A cycle whose number of passes only its times can tell.
 *
 * With `pass: "finished"` it calls no statement off, so none has a cut from it, and the
 * number of passes that run is known only from the decision about it.
 */
export interface IAutoMovieResolvedCycle {
  /** The cycle. */
  readonly address: IAutoMovieStagingAddress;

  /** Number of the moment at which it stops. */
  readonly until: number;

  /** Passes that were unrolled, as many as its bounds can need. */
  readonly passes: number;

  /**
   * Numbers of the moments at which each pass begins, one more than passes. The first is
   * the moment that the author names. That of each later pass `k` is a moment of the cycle
   * with the address of pass `k` and the side `begin`, and the period that leads to it has
   * the same address.
   */
  readonly begins: Int32Array;
}
