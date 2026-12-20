import type { IAutoMovieCompiledModel } from "./IAutoMovieCompiledModel";

/** A null split means the hit caused no break. */
export interface IAutoMovieModelBrokenSample {
  readonly type: "broken";
  readonly split: IAutoMovieCompiledModel.ISplit | null;
}
