import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

/** A run of adjacent placed shapes and the union of their finite bounds. */
export interface IHumanGroupShapeRange {
  /** First shape index. */
  start: number;

  /** Index after the last shape. */
  end: number;

  /** Union bounds, absent when a member's extrema are not finite and ordered. */
  bounds: IAutoMoviePhysicalShapeBounds.IResult | undefined;
}
