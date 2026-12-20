import type { IAutoMoviePhysicalShape } from "../physics/IAutoMoviePhysicalShape";
import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/**
 * Check moving parts against obstacles over the full joint transition.
 *
 * Exclude stationary supports. Refuse an uncertain interval that could
 * precede the reported contact or invalidate a claim of clearance.
 */
export interface IAutoMovieModelSweepRequest {
  readonly type: "sweep";
  readonly start: IAutoMovieModelReader.IState;
  readonly end: IAutoMovieModelReader.IState;
  readonly obstacles: readonly IAutoMoviePhysicalShape[];
}
