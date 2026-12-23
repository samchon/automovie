import type { IAutoMovieSolidIntersection } from "../../geometry/solid/IAutoMovieSolidIntersection";


/** A foot reading: the intersection point and its gap. */
export interface ISolidSharedCurveFootRead {
  point: IAutoMovieSolidIntersection.IPoint;
  gap: number;
}
