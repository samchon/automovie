import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The signed separation of two solids, written into a record that a caller
 * reuses.
 *
 * The distance is what the solids are apart, or minus the shortest translation
 * that parts them. Before rounding the world coordinates and gap separately,
 * `pointB - pointA` is `distance * normal`. While both
 * solids move, the distance changes by the normal component of the velocity of
 * the point of B less that of A, each point fixed to its solid.
 */
export interface ISeparation {
  /** Metres apart, negative inside. */
  distance: number;
  /** World unit direction from A to B. Moving B along it widens the gap. */
  readonly normal: IAutoMovieVector3;
  /** World point of A's surface. */
  readonly pointA: IAutoMovieVector3;
  /** World point of B's surface. */
  readonly pointB: IAutoMovieVector3;
  /** Optional contact centre, evaluated before the two world points are rounded. */
  readonly midpoint?: IAutoMovieVector3;
  /**
   * Whether no other place is as near. Where edges or faces run alongside each
   * other the points are the middle of all, and where several ways out are as
   * short this is one of them.
   */
  only: boolean;
}
