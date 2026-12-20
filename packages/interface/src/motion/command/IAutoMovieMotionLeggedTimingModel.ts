import type { IAutoMovieCompilerReference } from "../../compiler";
import type { IAutoMovieMotionLeggedTimingBinding } from "./IAutoMovieMotionLeggedTimingBinding";

/**
 * Resolve the standing hip, withers and any required mass on one model.
 *
 * A fitted movement sharing this clock must bind its support to the same
 * declaration, including the owner scope.
 */
export interface IAutoMovieMotionLeggedTimingModel
  extends IAutoMovieMotionLeggedTimingBinding.ICourse {
  readonly type: "model";
  readonly model: IAutoMovieCompilerReference<"model" | "supplied-model">;
  /**
   * Authored stride spread coordinate, overriding the seed when present.
   *
   * @minimum -1
   * @maximum 1
   */
  readonly tempo?: number;
}
