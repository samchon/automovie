import type { IAutoMovieMotionHumanPhasesCueTrack } from "./IAutoMovieMotionHumanPhasesCueTrack";
import type { IAutoMovieMotionHumanPhasesTempo } from "./IAutoMovieMotionHumanPhasesTempo";

/**
 * A phase that ends at a beat of a tempo or a cue track, or ahead of it.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPhasesBeat {
  /** The variant's tag. */
  type: "beat";

  /** Where the beats come from. */
  source: IAutoMovieMotionHumanPhasesTempo | IAutoMovieMotionHumanPhasesCueTrack;

  /**
   * Beats the action takes from the source. A regularized track is evened out
   * between the first and the last of them.
   *
   * @minimum 1
   * @multipleOf 1
   */
  count: number;

  /**
   * The beat the phase ends at, from zero. `count` ends it one closing
   * interval after the last beat.
   *
   * @minimum 0
   * @multipleOf 1
   */
  index: number;

  /**
   * Share of the interval before the beat that the phase leaves open. The
   * interval before the first beat begins at the action's start. 0 when absent.
   *
   * @minimum 0
   * @maximum 1
   */
  lead?: number;

  /**
   * Beats per minute of the closing interval after a lone beat. Several beats
   * repeat their last interval.
   *
   * @exclusiveMinimum 0
   */
  closing?: number;
}
