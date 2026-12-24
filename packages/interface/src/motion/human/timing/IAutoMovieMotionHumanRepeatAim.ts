import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanEffector } from "../templates/interaction/IAutoMovieMotionHumanEffector";

/**
 * A held axis aimed from one side to the other and back (a hose's sweep).
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanRepeatAim {
  /** The variant's tag: `aim`. */
  type: "aim";
  /** Defaults to alternating between the two named targets. */
  mode?: "between";
  /** The aimed axis's owner: a held prop's site or a hand. */
  effector: IAutoMovieMotionHumanEffector;
  /** The axis, a unit vector in the effector's frame. */
  axis: IAutoMovieVector3;
  /** The two targets swept between. */
  between: readonly [
    IAutoMovieMotionFrameTarget,
    IAutoMovieMotionFrameTarget,
  ];
}
