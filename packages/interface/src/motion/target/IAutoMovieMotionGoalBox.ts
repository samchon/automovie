import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/** An axis-aligned box in the target frame. */
export interface IAutoMovieMotionGoalBox {
  /** The variant's tag. */
  type: "box";
  /** The box's least corner, metres, in the target frame. */
  lower: IAutoMovieVector3;
  /** The box's greatest corner, metres, in the target frame. */
  upper: IAutoMovieVector3;
}
