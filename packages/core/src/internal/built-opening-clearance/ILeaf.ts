import type { IAutoMoviePlanarPoint } from "@automovie/interface";

/*
 * A panel's leaf rectangle at rest, in plan and height.
 */
export interface ILeaf {
  /*
   * Counter-clockwise convex hull of the rectangle's corners in plan.
   */
  polygon: IAutoMoviePlanarPoint[];

  /*
   * Lowest and highest world height of its corners, metres; a vertical turn
   * or a horizontal slide keeps both.
   */
  low: number;
  high: number;
}
