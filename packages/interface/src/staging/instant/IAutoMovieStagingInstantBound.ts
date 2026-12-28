import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";
import type { IAutoMovieStagingDuration } from "./IAutoMovieStagingDuration";

/**
 * How long after another moment this one comes.
 *
 * Equal bounds state an exact duration. A preferred duration gives way, and the
 * report states by how many seconds. A bound never gives way.
 */
export interface IAutoMovieStagingInstantBound {
  /** The other moment. */
  readonly after: IAutoMovieInstantReference;

  /** Least seconds after it, negative for before. Absent, no lower bound. */
  readonly least?: IAutoMovieStagingNumber;

  /** Greatest seconds after it. Absent, no upper bound. */
  readonly most?: IAutoMovieStagingNumber;

  /**
   * Seconds that are wanted within the bounds. Absent, nothing is wanted, and the
   * moment comes as early as the bounds and the limits of the bodies allow. That
   * is the hardest effort and no natural duration, so a warning names a moment
   * that only limits place.
   */
  readonly prefers?: IAutoMovieStagingDuration;

  /**
   * When the preferred number of seconds evaluates to zero, require the two
   * moments to coincide. Other preferences still give way. Absent, even a
   * zero preference may move within the stated bounds.
   */
  readonly exactZero?: boolean;
}
