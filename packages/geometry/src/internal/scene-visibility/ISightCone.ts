import type { IAutoMovieVector3 } from "@automovie/interface";

/** The directions in which a point still sees, as one convex cone. */
export interface ISightCone {
  /**
   * Unit directions of the cone's edges in order around it. Empty when nothing
   * is seen.
   */
  rays: IAutoMovieVector3[];

  /** Unit normals of its bounding planes, pointing into the cone. */
  planes: IAutoMovieVector3[];
}
