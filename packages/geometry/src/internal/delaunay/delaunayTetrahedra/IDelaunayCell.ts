import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A tetrahedron of the growing mesh with its circumsphere.
 */
export interface IDelaunayCell {
  /**
   * Its four points, positively oriented.
   */
  corners: [number, number, number, number];

  /**
   * Whether a point lies strictly inside its circumsphere.
   */
  circumscribes: (p: IAutoMovieVector3) => boolean;
}
