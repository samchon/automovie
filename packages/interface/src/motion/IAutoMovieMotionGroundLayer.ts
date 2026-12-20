import type { IAutoMovieCompilerReference } from "../compiler";

/** A support patch in a declared environment. */
export interface IAutoMovieMotionGroundLayer {
  readonly type: "layer";
  readonly environment: IAutoMovieCompilerReference<"environment">;
  readonly space: string;
  /** Restrict support to one patch. Omit to query the whole space. */
  readonly surfaceId?: string;
}
