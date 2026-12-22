import type { IAutoMovieSolidIntersection } from "@automovie/interface";

/** A foot reading: the intersection point and its gap. */
export interface ISolidSharedCurveFootRead {
  point: IAutoMovieSolidIntersection.IPoint;
  gap: number;
}
