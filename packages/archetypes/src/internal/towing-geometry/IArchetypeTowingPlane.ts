import type { IAutoMovieVector3 } from "@automovie/interface";

/** A flat piece of ground: a point on it and its upward unit normal. */
export interface IArchetypeTowingPlane {
  /** A point on the plane, world metres. */
  point: IAutoMovieVector3;

  /** The plane's unit normal; its `y` must be positive, so it faces up. */
  normal: IAutoMovieVector3;
}
