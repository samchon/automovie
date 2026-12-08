import type { IAutoMovieVector3 } from "@automovie/interface";

/** One reference plane and the prepared guide centre over the pass. */
export interface IRimPassage {
  /** The rim's normal at the crossing. */
  normal: IAutoMovieVector3;

  /** The rim's first edge, across the normal. */
  edge: IAutoMovieVector3;

  /** The rim's centre at an action second. */
  centre(t: number): IAutoMovieVector3;
}
