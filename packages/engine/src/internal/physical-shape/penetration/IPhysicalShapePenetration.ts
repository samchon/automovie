import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * A penetration between two convex colliders, world metres.
 */
export interface IPhysicalShapePenetration {
  /*
   * The shortest separating translation's length, metres.
   */
  depth: number;

  /*
   * Its unit direction, from the first shape toward the second.
   */
  normal: IAutoMovieVector3;

  /*
   * The first shape's deepest point.
   */
  pointA: IAutoMovieVector3;

  /*
   * The second shape's deepest point.
   */
  pointB: IAutoMovieVector3;
}
