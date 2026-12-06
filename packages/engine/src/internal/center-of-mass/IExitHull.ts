import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * How far a point, inside or outside, may move along a unit horizontal direction
 * before it leaves the hull, metres; negative when the point is already outside
 * along it.
 */
export type IExitHull = (
  point: IAutoMovieVector3,
  direction: IAutoMovieVector3,
) => number;
