import type { IAutoMovieMotionLegged } from "../entity/legged/IAutoMovieMotionLegged";
import type { IAutoMovieMotionLeggedTimingBinding } from "./IAutoMovieMotionLeggedTimingBinding";

/**
 * Plan strides from measured dimensions without requiring a model.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionLeggedTimingMeasured
  extends IAutoMovieMotionLeggedTimingBinding.ICourse {
  readonly type: "measured";
  readonly body: IAutoMovieMotionLegged.IBody;
}
