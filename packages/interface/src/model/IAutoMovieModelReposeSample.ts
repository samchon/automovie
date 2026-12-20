import type { IAutoMovieCompiledModel } from "./IAutoMovieCompiledModel";

/** New rest model with the requested contacts. */
export interface IAutoMovieModelReposeSample {
  readonly type: "repose";
  readonly model: IAutoMovieCompiledModel;
}
