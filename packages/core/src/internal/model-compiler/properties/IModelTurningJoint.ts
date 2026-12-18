import type { IAutoMovieVector3 } from "@automovie/interface";

/** The line a joint turns about, in the model's space at rest. */
export interface IModelTurningJoint {
  /** A point of the line, metres. */
  readonly point: IAutoMovieVector3;

  /** Unit direction. */
  readonly axis: IAutoMovieVector3;
}
