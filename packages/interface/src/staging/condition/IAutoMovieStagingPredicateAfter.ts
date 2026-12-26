import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";

/**
 * A moment has come: true from that moment on, and false before it or when the
 * moment never comes.
 *
 * Seen from the right its own second belongs to it, and seen from the left it
 * does not, matching an interval that begins at the moment and runs to the end
 * of the staging.
 */
export interface IAutoMovieStagingPredicateAfter {
  /** The variant. */
  readonly type: "after";

  /** The moment from which this holds. */
  readonly moment: IAutoMovieInstantReference;
}
