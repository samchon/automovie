import type { IAutoMovieCompiledModelPose } from "./IAutoMovieCompiledModelPose";

/** Resolved line anchors and span in model metres. */
export interface IAutoMovieModelSpanSample {
  readonly type: "span";
  readonly span: IAutoMovieCompiledModelPose.ILine;
}
