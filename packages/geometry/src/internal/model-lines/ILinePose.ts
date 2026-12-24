import type {
  IAutoMovieAffordance,
  IAutoMovieCompiledModel,
  IAutoMovieModelPart,
  IAutoMovieModelSpanSample,
} from "@automovie/interface";

export interface ILinePose {
  readonly parts: IAutoMovieModelPart[];
  readonly affordances: IAutoMovieAffordance[];
  span(line: IAutoMovieCompiledModel.ILine): IAutoMovieModelSpanSample.ILine;
}
