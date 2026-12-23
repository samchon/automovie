import type { IAutoMovieStagingAddress } from "../report/IAutoMovieStagingAddress";

/** One moment of a staging, still without a second. */
export interface IAutoMovieResolvedMoment {
  /** The statement that owns it, or `null` for the begin and end of the staging. */
  readonly statement: IAutoMovieStagingAddress | null;

  /** Which moment of the statement. */
  readonly side: "at" | "begin" | "end";

  /** Its second when the author fixed it, else `null`. */
  readonly second: number | null;
}
