import type { IAutoMovieMotionOccurrence } from "./IAutoMovieMotionOccurrence";
import type { IAutoMovieMotionLegged } from "../entity/legged/IAutoMovieMotionLegged";

/** The requested leggedMove result of one command. */
export interface IAutoMovieMotionLeggedMoveOutput {
  /** The result category. */
  readonly type: "leggedMove";

  /** Authored use that requested this result. */
  readonly occurrence: IAutoMovieMotionOccurrence;

  /** Result in the producing law’s original units and failure policy. */
  readonly value: IAutoMovieMotionLegged.IMoveResult;
}
