import type { IAutoMovieVector3 } from "@automovie/interface";

/** World axes turned so that one direction is y. */
export interface ILevelFrame {
  /** World to level axes. */
  readonly enter: (vector: IAutoMovieVector3) => IAutoMovieVector3;

  /** Level axes to world. */
  readonly leave: (vector: IAutoMovieVector3) => IAutoMovieVector3;
}
