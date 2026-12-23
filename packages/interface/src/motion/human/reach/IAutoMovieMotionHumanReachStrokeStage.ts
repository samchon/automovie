import type { IAutoMovieMotionHumanEffector } from "../templates/interaction/IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanPhases } from "../timing/IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanRepeat } from "../timing/IAutoMovieMotionHumanRepeat";

/**
 * A stroke repeated between two instants, joined to the stages around it.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanReachStrokeStage<
  Instant extends string = IAutoMovieMotionHumanPhases.Instant,
> {
  /** The variant's tag: `stroke`. */
  type: "stroke";
  /** The stroke. */
  stroke: IAutoMovieMotionHumanRepeat.IStroke;
  /** The point that strokes; the preceding goal stage's effector when absent. */
  effector?: IAutoMovieMotionHumanEffector;
  /** How many cycles. */
  count: number;
  /** The instant the first cycle starts. */
  start: Instant;
  /** The instant the last cycle ends. */
  end: Instant;
  /** A prefix naming each cycle's decisive point; no events when absent. */
  events?: string;
  /**
   * The amplitude's shape over the cycles: `sine2` scales cycle n by sin²(π(n
   *
   * - ½)/count); `flat` when absent.
   */
  envelope?: "flat" | "sine2";
}
