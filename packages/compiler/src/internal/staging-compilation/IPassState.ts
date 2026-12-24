import type { AutoMovieKinematicsMomentTimes } from "@automovie/kinematics";

import type { IAskedDuration } from "./IAskedDuration";

/**
 * What the rounds before have found.
 *
 * A round makes a new state from the old one and reads no answer of its own, so nothing
 * depends on itself.
 */
export interface IPassState {
  /** Bounds that movements need. */
  readonly durations: readonly IAskedDuration[];

  /** Seconds that the poses gave to declared durations. */
  readonly wanted: readonly AutoMovieKinematicsMomentTimes.IWanted[];

  /**
   * Rounds that were done, by their kind and the step that they were done for. A step is named
   * by its first body and the moment from which it moves that body, because its number may
   * change with the seconds.
   */
  readonly counts: ReadonlyMap<string, number>;
}
