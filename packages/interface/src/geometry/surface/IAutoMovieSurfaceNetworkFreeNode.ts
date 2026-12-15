import type { IAutoMovieVector3 } from "../primitive/IAutoMovieVector3";

/** A node at a position. */
export interface IAutoMovieSurfaceNetworkFreeNode {
  /** Discriminator. */
  type: "point";

  /** Metres. */
  position: IAutoMovieVector3;
}
