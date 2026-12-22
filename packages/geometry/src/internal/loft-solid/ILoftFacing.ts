import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** How the skin of a loft lies at one point. */
export interface ILoftFacing {
  /** Unit normal on either side. Zero where the skin has none. */
  readonly normal: AutoMovieVector3Tuple;
  /** Greatest turn of the normal per length towards the points beside it. */
  readonly curvature: number;
  /** Distance that the skin may leave this point beyond the tolerance. */
  readonly slack?: number;
}
