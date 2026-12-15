import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** Static axis-aligned world exclusion box. */
export interface IAutoMovieSoftColliderBox {
  /** Discriminator. */
  kind: "box";

  /** Stable collider identity within the domain. */
  id: string;

  /** Minimum corner. */
  min: IAutoMovieVector3;

  /** Maximum corner, strictly greater on every axis. */
  max: IAutoMovieVector3;
}
