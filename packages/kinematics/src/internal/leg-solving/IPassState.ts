import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { IFoundTouch } from "../contact-resting/IFoundTouch";
import type { IAskedDuration } from "../schedule-setting/IAskedDuration";
import type { IReachedBody } from "./IReachedBody";

/**
 * What the rounds before have found.
 *
 * A round makes a new state from the old one and reads no answer of its own, so nothing
 * depends on itself.
 */
export interface IPassState {
  /** Bounds that movements need. */
  readonly durations: readonly IAskedDuration[];

  /**
   * Least times of the ways between the poses, by the step that found them. A step replaces its
   * own, because other seconds may give it other ways.
   */
  readonly limits: ReadonlyMap<string, readonly IAskedDuration[]>;

  /** Seconds that the poses gave to declared durations. */
  readonly wanted: readonly AutoMovieKinematicsMomentTimes.IWanted[];

  /**
   * Rounds that were done, by their kind and the step that they were done for. A step is named
   * by its first body and the moment from which it moves that body, because its number may
   * change with the seconds.
   */
  readonly counts: ReadonlyMap<string, number>;

  /** Touches of bodies that no statement foresaw, in order of time. Absent, none was found. */
  readonly touches?: readonly IFoundTouch[];

  /**
   * Where finished movements had each body and its loose matter when something came to a loose thing that
   * ran without it, by the number of the body. The loose things are grouped around these boxes too, and a
   * later round only adds to them. Absent, nothing did.
   */
  readonly reached?: readonly (IReachedBody | undefined)[];
}
