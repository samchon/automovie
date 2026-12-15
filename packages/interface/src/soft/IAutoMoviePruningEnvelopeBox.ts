import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** Axis-aligned recipe-frame pruning box. */
export interface IAutoMoviePruningEnvelopeBox {
  /** Discriminator. */
  kind: "box";

  /** Minimum corner. */
  min: IAutoMovieVector3;

  /** Maximum corner, strictly greater on every axis. */
  max: IAutoMovieVector3;
}
