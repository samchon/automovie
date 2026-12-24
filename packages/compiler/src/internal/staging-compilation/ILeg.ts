import type { IAutoMovieResolvedDecision, IAutoMovieStagedState } from "@automovie/interface";

import type { ILooseRun } from "./ILooseRun";
import type { IMovement } from "./IMovement";

/**
 * What is finished and decided when a leg of a staging begins.
 *
 * A leg is the time from one decided second to the next. Everything that it takes over is named
 * by address, because a group that is taken gives the numbers behind it another meaning.
 */
export interface ILeg {
  /** The second at which it begins. */
  readonly second: number;

  /** The key of the moment that ended the leg before, or `null` at the begin of the staging. */
  readonly by: string | null;

  /** What was decided so far about choices and cycles. */
  readonly decided: readonly IAutoMovieResolvedDecision[];

  /** The second of every moment that has passed, by the keys of `momentKeys`. */
  readonly passed: ReadonlyMap<string, number>;

  /** The seconds that curves wanted for durations that have begun, by the keys of `durationKeys`. */
  readonly curved: ReadonlyMap<string, number>;

  /**
   * The runs of loose things up to `second`. Their numbers are those of the reading that each was
   * run with, and only `end` of the last one, `fits` and `parted` are carried on.
   */
  readonly loose: readonly ILooseRun[];

  // @todo The courses of round sides, which no state holds.

  /**
   * The finished curves up to `second`, and beyond it for bodies that the decision does not
   * concern. `null` at the begin of the staging.
   */
  readonly movement: IMovement | null;

  /** The state of the bodies that begin here, read from the left, or `null` when none does. */
  readonly state: IAutoMovieStagedState | null;

  /** Ids of the bodies that begin here. */
  readonly bodies: ReadonlySet<string>;
}
