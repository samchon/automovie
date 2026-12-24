import type { IAutoMovieVector3 } from "@automovie/interface";

/** A scale along the world axes that stands for one along the file's axes. */
export interface IBvhScale {
  scale: IAutoMovieVector3;

  /** Whether nothing of the file's scale is lost. */
  exact: boolean;
}
