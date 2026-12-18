import type { IAutoMovieVector3 } from "@automovie/interface";

/** A turning joint and the sliding joint it follows, at rest in the model. */
export interface IModelMechanism {
  /** A point of the turning joint's axis. */
  readonly centre: IAutoMovieVector3;

  /** The unit axis it turns about, right-handed. */
  readonly axis: IAutoMovieVector3;

  /** The point that turns. */
  readonly held: IAutoMovieVector3;

  /** The point that slides. */
  readonly drawn: IAutoMovieVector3;

  /** The unit direction it slides along. */
  readonly toward: IAutoMovieVector3;
}
