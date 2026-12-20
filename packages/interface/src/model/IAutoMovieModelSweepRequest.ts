import type { IAutoMoviePhysicalShape } from "../physics/IAutoMoviePhysicalShape";
import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/** Check obstacles over the full unit phase of a joint transition. */
export interface IAutoMovieModelSweepRequest {
  readonly type: "sweep";
  readonly start: IAutoMovieModelReader.IState;
  readonly end: IAutoMovieModelReader.IState;
  readonly obstacles: readonly IAutoMoviePhysicalShape[];
}
