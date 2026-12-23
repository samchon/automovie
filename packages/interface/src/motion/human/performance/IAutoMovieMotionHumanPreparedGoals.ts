import type { IAutoMovieMotionHumanPreparedFits } from "./IAutoMovieMotionHumanPreparedFits";
import type { IAutoMovieMotionHumanPreparedTrackBase } from "./IAutoMovieMotionHumanPreparedTrackBase";

/**
 * Where a posture track's limb and digit goals close: among the limbs' tracks,
 * over those listed before it.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPreparedGoals
  extends IAutoMovieMotionHumanPreparedTrackBase {
  /** The variant's tag. */
  type: "goals";

  /** The posture track's name. */
  of: string;

  /** The posture track's place among the motion's, taken as it is ordered. */
  slot: number;

  /**
   * What the goals are closed from, once the performance has prepared the
   * placed act; a read before closes each goal on its own.
   */
  fits?: IAutoMovieMotionHumanPreparedFits;
}
