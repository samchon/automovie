import type { IAutoMovieVector3 } from "@automovie/interface";

/** The line between two anchors, in the model. */
export interface IModelRun {
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;

  /** Midway between them. */
  readonly middle: IAutoMovieVector3;

  /** Distance between them, metres. */
  readonly length: number;
}
