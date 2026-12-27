import type { IAutoMovieResolvedDecision } from "@automovie/interface";

import type { ILockChange } from "../joint-keeping/ILockChange";
import type { ILegTies } from "./ILegTies";

/**
 * What is decided and known when a leg of a staging begins.
 *
 * A leg is the time from one decided second to the next. Everything here is named by address,
 * because a group that is taken gives the numbers behind it another meaning. The finished curves
 * follow from the seconds of a plan, so `IOpenedLeg` holds them.
 */
export interface ILeg {
  /** The second at which it begins. Negative infinity for the first one, which begins with the staging. */
  readonly second: number;

  /** The key of the preceding end, or `null` at the staging start or before its unnamed changes are marked. */
  readonly by: string | null;

  /** What was decided so far about choices and cycles. */
  readonly decided: readonly IAutoMovieResolvedDecision[];

  /** The second of every moment that has passed, by the keys of `momentKeys`. */
  readonly passed: ReadonlyMap<string, number>;

  /** The seconds that curves wanted for durations that have begun, by the keys of `durationKeys`. */
  readonly curved: ReadonlyMap<string, number>;

  /** Changes of the locks that hold only while something is true, in order of time. */
  readonly locks: readonly ILockChange[];

  /**
   * The seconds at which bodies that met on the way have ended a leg, in order of time. No statement names them. Absent,
   * none has.
   */
  readonly meets?: readonly number[];

  /** What the ties of the rigs remember. Absent, no tie can change, or it is the first leg and not read yet. */
  readonly ties?: ILegTies;
}
