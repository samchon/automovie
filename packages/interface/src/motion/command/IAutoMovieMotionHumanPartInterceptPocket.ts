import type { AutoMovieHumanSide } from "../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionFrameTargetWorn } from "../frame/IAutoMovieMotionFrameTargetWorn";

/** A worn glove's pocket, which keeps the prop. */
export interface IAutoMovieMotionHumanPartInterceptPocket {
  readonly type: "pocket";

  /** The glove and its pocket. */
  readonly target: IAutoMovieMotionFrameTargetWorn;

  /** The hand that wears it. */
  readonly side: AutoMovieHumanSide;
}
