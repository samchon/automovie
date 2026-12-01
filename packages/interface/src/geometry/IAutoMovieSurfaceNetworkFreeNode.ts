import type { IAutoMovieVector3 } from "./IAutoMovieVector3";

/** A node at a position. */
export interface IAutoMovieSurfaceNetworkFreeNode {
  /** Discriminator. */
  type: "point";

  /** Metres. */
  position: IAutoMovieVector3;
}
