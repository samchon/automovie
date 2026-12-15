import type { IAutoMovieMotionHumanPreparedFits } from "./IAutoMovieMotionHumanPreparedFits";
import type { IAutoMovieMotionHumanPreparedTrackBase } from "./IAutoMovieMotionHumanPreparedTrackBase";

/**
 * Where a posture track's limb and digit goals close: among the limbs' tracks,
 * over those listed before it.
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
