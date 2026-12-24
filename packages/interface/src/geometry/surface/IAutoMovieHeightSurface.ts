import type { IAutoMovieHeightRule } from "./IAutoMovieHeightRule";

/** What states the height of a ground: a scene surface or a built support. */
export interface IAutoMovieHeightSurface {
  /** Its height at each point of the ground plan. */
  readonly height: IAutoMovieHeightRule;
}
