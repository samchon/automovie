import type { IAutoMovieVector3 } from "@automovie/interface";

/** Normal of the plane that fits points best. */
export interface ISurfaceNormalFit {
  /** Unit normal, on the side from which the point order runs counter clockwise. */
  normal: IAutoMovieVector3;
  /** Whether the point order encloses an area, so that the side is known. */
  wound: boolean;
}
