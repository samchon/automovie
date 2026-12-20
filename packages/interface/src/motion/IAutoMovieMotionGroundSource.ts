import type { IAutoMovieCompilerReference } from "../compiler";

/** A support request. The compiler binds a terrain reader to this layer. */
export interface IAutoMovieMotionGroundSource {
  readonly environment: IAutoMovieCompilerReference;
  readonly space: string;
}
