import type { IAutoMovieStagingPredicate } from "../condition/IAutoMovieStagingPredicate";
import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";

/**
 * The first moment at which something becomes true, such as the first meeting
 * of two surfaces.
 *
 * An event that never comes is reported, and what waits for it to begin does not
 * happen. What it would have ended lasts on.
 */
export interface IAutoMovieStagingInstantEvent {
  /** The variant. */
  readonly type: "event";

  /** What must become true. */
  readonly that: IAutoMovieStagingPredicate;

  /** Nothing before this moment counts. Absent, the begin of the staging. */
  readonly after?: IAutoMovieInstantReference;
}
