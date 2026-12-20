import type { IAutoMovieCompilerReference } from "../compiler";

/** A support request. The compiler binds a terrain reader to this layer. */
export interface IAutoMovieMotionGroundSource {
  readonly environment: IAutoMovieCompilerReference<"environment">;
  readonly space: string;
  /** Restrict a placement to this support patch within its space. */
  readonly surfaceId?: string;
}
