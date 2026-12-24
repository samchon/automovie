import type { IAutoMovieVector3 } from "@automovie/interface";

/** Where a surface touches another one or comes nearest to it, in the axes of the other one's frame. */
export interface IRoundTouch {
  /** Metres between both, below 0 where they overlap. */
  readonly distance: number;

  /** From the origin of the frame of the surface to its own point there, metres. */
  readonly arm: IAutoMovieVector3;

  /** Unit normal there, from the other surface toward this one. */
  readonly up: IAutoMovieVector3;

  /**
   * Unit axes that span the plane of touch. They are `+X` and `+Z` of the other frame, turned
   * the shortest way that brings its `+Y` to the normal.
   */
  readonly level: readonly [x: IAutoMovieVector3, z: IAutoMovieVector3];

  /** Whether the distance changes no faster than the points of the surface move. */
  readonly bounded: boolean;
}
