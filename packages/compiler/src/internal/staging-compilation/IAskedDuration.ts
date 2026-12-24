import type { IAutoMovieResolvedDuration } from "@automovie/interface";

/** A bound between two moments that was found while the movement was worked out. */
export interface IAskedDuration {
  /** The bound. */
  readonly bound: IAutoMovieResolvedDuration;

  /** Number of the statement whose movement it bounds, or -1 when no single one does. */
  readonly statement: number;
}
