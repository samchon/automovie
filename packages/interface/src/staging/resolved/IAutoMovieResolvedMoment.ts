import type { IAutoMovieStagingAddress } from "../report/IAutoMovieStagingAddress";

/** One moment of a staging, still without a second. */
export interface IAutoMovieResolvedMoment {
  /** The statement that owns it, or `null` for the begin and end of the staging. */
  readonly statement: IAutoMovieStagingAddress | null;

  /** Which moment of the statement. */
  readonly side: "at" | "begin" | "end";

  /** Its second when the author fixed it, else `null`. */
  readonly second: number | null;

  /** The two moments between which it lies at a fixed share, else `null`. */
  readonly between: IAutoMovieResolvedMoment.IBetween | null;

  /**
   * Equally near offsets in seconds when interpolations reach this moment
   * from either side at an exact midpoint. A later reference may use one
   * only from the same origin and only without an exact match.
   */
  readonly offsetTies?: readonly number[];

  /**
   * Seconds by which a manner moves this moment alone, 0 without one. It acts after
   * all seconds are found and within the bounds.
   */
  readonly shift: number;
}
export namespace IAutoMovieResolvedMoment {
  /** Its second is `(1 - share)` times that of `from` plus `share` times that of `to`. */
  export interface IBetween {
    /** Number of one moment. */
    readonly from: number;

    /** Number of the other moment. */
    readonly to: number;

    /** The share. */
    readonly share: number;
  }
}
