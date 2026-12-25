import type { IAutoMovieVector3 } from "@automovie/interface";

/** The creases of the skin of both hands over the rest surface. */
export interface IHumanHandCreases {
  /**
   * Whether a crease may come within the breadth of a triangle.
   *
   * @param point Rest place, metres.
   * @param normal Unit normal there.
   */
  near(point: IAutoMovieVector3, normal: IAutoMovieVector3): boolean;

  /**
   * Share of a whole crease at a place, zero away from all of them.
   *
   * @param point Rest place, metres.
   * @param normal Unit normal there.
   */
  depth(point: IAutoMovieVector3, normal: IAutoMovieVector3): number;
}
