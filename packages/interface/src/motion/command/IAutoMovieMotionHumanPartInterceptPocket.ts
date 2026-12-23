import type { AutoMovieHumanSide } from "../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionFrameTargetWorn } from "../frame/IAutoMovieMotionFrameTargetWorn";

/**
 * A worn glove's pocket, which keeps the prop.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartInterceptPocket {
  readonly type: "pocket";

  /** The glove and its pocket. */
  readonly target: IAutoMovieMotionFrameTargetWorn;

  /** The hand that wears it. */
  readonly side: AutoMovieHumanSide;
}
