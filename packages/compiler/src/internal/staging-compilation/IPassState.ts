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

  /** Pairs of moments, as `from:to`, between which a declared second allows no more time. */
  readonly refused: ReadonlySet<string>;

  /** Rounds that were done, by their kind and what they were done for. */
  readonly counts: ReadonlyMap<string, number>;
}
