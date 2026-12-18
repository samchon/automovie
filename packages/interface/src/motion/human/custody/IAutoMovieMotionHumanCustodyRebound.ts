import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanPhases } from "../timing/IAutoMovieMotionHumanPhases";

/**
 * A push that bounces the prop once on a surface back into the releasing hand
 * (a dribble).
 *
 * @template Instant The instants the phases name.
 */
export interface IAutoMovieMotionHumanCustodyRebound<
  Instant extends string = IAutoMovieMotionHumanPhases.Instant,
> {
  /** The variant. */
  type: "rebound";
  /**
   * The instant the releasing hand takes the prop back, after the release. When
   * absent, the prop is pushed straight down just hard enough to rise again to
   * where it left the hand.
   */
  time?: Instant;
  /** The surface it bounces on; the floor under the release point when absent. */
  surface?: IAutoMovieMotionFrameTarget;
}
