import type { IAutoMoviePhysicalShape } from "../physics/IAutoMoviePhysicalShape";
import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/**
 * Check moving parts against obstacles over the full joint transition.
 *
 * Exclude stationary supports. Boxes that one hinge or slide carries are solved
 * exactly. Other solids, chains of joints and bent transmissions count as touching
 * from a gap of one micrometre. A moving part without a collider is told and left out.
 */
export interface IAutoMovieModelSweepRequest {
  readonly type: "sweep";
  readonly start: IAutoMovieModelReader.IState;
  readonly end: IAutoMovieModelReader.IState;
  readonly obstacles: readonly IAutoMoviePhysicalShape[];
}
