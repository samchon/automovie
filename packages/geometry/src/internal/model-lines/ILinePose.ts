import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
  IAutoMovieModelSpanSample,
} from "@automovie/interface";

export interface ILinePose {
  readonly parts: IAutoMovieModelPart[];
  readonly affordances: IAutoMovieModelPlace[];
  span(line: IAutoMovieCompiledModel.ILine): IAutoMovieModelSpanSample.ILine;
}
