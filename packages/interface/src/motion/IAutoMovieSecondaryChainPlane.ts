import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/** A plane whose back the chain cannot enter, world metres. */
export interface IAutoMovieSecondaryChainPlane {
  /** The discriminator. */
  type: "plane";

  /** A point on the plane. */
  point: IAutoMovieVector3;

  /** The unit normal toward the allowed side. */
  normal: IAutoMovieVector3;
}
