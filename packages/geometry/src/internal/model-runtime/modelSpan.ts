import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelSpanSample,
} from "@automovie/interface";

import type { ILinePose } from "../model-lines/ILinePose";

export function modelSpan(
  line: IAutoMovieCompiledModel.ILine,
  pose: ILinePose,
): IAutoMovieModelSpanSample.ILine {
  return pose.span(line);
}
