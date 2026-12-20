import type { IAutoMovieCompiledModel } from "./IAutoMovieCompiledModel";
import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/** Evaluate a hit at the selected pose. */
export interface IAutoMovieModelBrokenRequest {
  readonly type: "broken";
  readonly state: IAutoMovieModelReader.IState;
  readonly hit: IAutoMovieCompiledModel.IHit;
}
