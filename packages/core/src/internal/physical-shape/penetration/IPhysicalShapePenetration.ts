import type { IAutoMovieVector3 } from "@automovie/interface";

/** A penetration between two convex colliders, in world metres. */
export interface IPhysicalShapePenetration {
  /** Length of the shortest separating translation. */
  depth: number;

  /** Unit separating direction, from the first shape toward the second. */
  normal: IAutoMovieVector3;

  /** The first shape's deepest point. */
  pointA: IAutoMovieVector3;

  /** The second shape's deepest point. */
  pointB: IAutoMovieVector3;
}
