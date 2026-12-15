import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanEffector } from "../templates/interaction/IAutoMovieMotionHumanEffector";

/** A held axis aimed from one side to the other and back (a hose's sweep). */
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
