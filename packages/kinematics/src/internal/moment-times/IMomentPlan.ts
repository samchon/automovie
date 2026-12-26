import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { IGivenBound } from "./IGivenBound";

/**
 * What is settled about a staging before its next moments are planned.
 *
 * The first plan knows what the author stated. Each event that comes and each moment that
 * calls something off gives the next plan, which keeps every second before it.
 */
export interface IMomentPlan {
  /** Second of each moment that was stated or that has passed, `null` for one to be found. */
  readonly seconds: readonly (number | null)[];

  /** Moments that do not come by themselves: open events, and what was called off. */
  readonly never: ReadonlySet<number>;

  /** Statements that may still be called off. */
  readonly cuts: readonly AutoMovieKinematicsMomentTimes.ICut[];

  /** Numbers of durations of what was called off. They ask nothing any more. */
  readonly left: ReadonlySet<number>;

  /** Numbers of durations that would bring a moment before one that already came. */
  readonly late: ReadonlySet<number>;

  /** Numbers of durations that the caller hands over as passed. They are measured and ask nothing. */
  readonly passed: ReadonlySet<number>;

  /**
   * Moments inside a statement that ended before them, and instants that only called-off
   * statements name. The staging may end before them too.
   */
  readonly inner: ReadonlySet<number>;

  /** The second up to which everything has passed, `null` for the first plan. */
  readonly now: number | null;

  /** Seconds of the plan before this one, `null` for the first plan. */
  readonly before: Float64Array | null;

  /** Seconds that curves gave in the plan before, by the number of the duration. */
  readonly wishes: ReadonlyMap<number, number>;

  /** Bounds that earlier plans left out between moments that have passed. */
  readonly given: readonly IGivenBound[];

  /** What else was not as it was asked in earlier plans. */
  readonly told: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[];
}
