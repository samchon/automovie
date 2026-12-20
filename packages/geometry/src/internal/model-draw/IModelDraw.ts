import type { IAutoMovieCompiledModel } from "@automovie/interface";

export interface IModelDraw {
  readonly dimensions: IAutoMovieCompiledModel["dimensions"];
  readonly provenance: IAutoMovieCompiledModel.IProvenance;
}
