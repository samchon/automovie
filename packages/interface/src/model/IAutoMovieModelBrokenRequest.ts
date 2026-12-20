import type { IAutoMovieCompiledModel } from "./IAutoMovieCompiledModel";
import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/** Evaluate a hit at the selected pose. */
export interface IAutoMovieModelBrokenRequest {
  readonly type: "broken";
  readonly state: IAutoMovieModelReader.IState;
  readonly hit: IAutoMovieCompiledModel.IHit;
  /** Also prepare a display model for each surviving piece when the hit breaks the model. */
  readonly scenes?: true;
}
