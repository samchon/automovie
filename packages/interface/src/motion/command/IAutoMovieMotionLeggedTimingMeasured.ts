import type { IAutoMovieMotionLegged } from "../entity/legged/IAutoMovieMotionLegged";
import type { IAutoMovieMotionLeggedTimingBinding } from "./IAutoMovieMotionLeggedTimingBinding";

/** Plan strides from measured dimensions without requiring a model. */
export interface IAutoMovieMotionLeggedTimingMeasured
  extends IAutoMovieMotionLeggedTimingBinding.ICourse {
  readonly type: "measured";
  readonly body: IAutoMovieMotionLegged.IBody;
}
