import type {
  IAutoMovieCompiledModelPose,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IResolvedLine {
  readonly span: IAutoMovieCompiledModelPose.ILine;
  readonly direction: IAutoMovieVector3;
  /** Where the width of a flat line lies, square to the line or not. */
  readonly across: IAutoMovieVector3 | null;
  readonly frames: ReadonlyMap<string, IAutoMovieTransform>;
}
