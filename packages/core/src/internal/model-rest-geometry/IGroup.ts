import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * One coplanar group: the plane its first triangle seeded and every vertex
 * that joined it.
 */
export interface IGroup {
  /**
   * The seed triangle's outward unit normal.
   */
  normal: IAutoMovieVector3;

  /**
   * The seed triangle's plane offset.
   */
  offset: number;

  /**
   * Every vertex of the group's triangles in world metres.
   */
  points: IAutoMovieVector3[];
}
