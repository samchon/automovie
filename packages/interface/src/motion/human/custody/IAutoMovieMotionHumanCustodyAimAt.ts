import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/**
 * A target the prop reaches a flight time after release (a pass led to a
 * runner).
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanCustodyAimAt {
  /** The variant. */
  type: "target";
  /** The target, read at the arrival second, so a moving receiver is led. */
  target: IAutoMovieMotionFrameTarget;
  /**
   * The flight time from release to arrival, seconds, more than 0.
   *
   * @exclusiveMinimum 0
   */
  duration: number;
  /**
   * How far the arrival may miss the target, metres (a receiver's catching
   * radius); the defaults' `contact.touch` when absent. The arrival scatters
   * within it by the thrower's skill.
   */
  tolerance?: number;
}
