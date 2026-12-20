import type {
  IAutoMovieCompiledModelPose, IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";

export interface IResolvedLine {
  readonly span: IAutoMovieCompiledModelPose.ILine;
  readonly direction: IAutoMovieVector3;
  readonly frames: ReadonlyMap<string, IAutoMovieTransform>;
}
