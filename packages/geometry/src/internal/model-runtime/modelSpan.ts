import type {
  IAutoMovieCompiledModel,
  IAutoMovieCompiledModelPose,
} from "@automovie/interface";

import type { ILinePose } from "../model-lines/ILinePose";

export function modelSpan(
  line: IAutoMovieCompiledModel.ILine,
  pose: ILinePose,
): IAutoMovieCompiledModelPose.ILine {
  return pose.span(line);
}
