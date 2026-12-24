import type {
  IAutoMovieAffordance,
  IAutoMovieCompiledModel,
  IAutoMovieCompiledModelPose,
  IAutoMovieModelPart,
} from "@automovie/interface";

export interface ILinePose {
  readonly parts: IAutoMovieModelPart[];
  readonly affordances: IAutoMovieAffordance[];
  span(line: IAutoMovieCompiledModel.ILine): IAutoMovieCompiledModelPose.ILine;
}
