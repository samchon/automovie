import type { IAutoMovieVector3 } from "@automovie/interface";

/** World-aligned screw axis for one coordinate in an articulated Jacobian. */
export interface IArticulatedJacobianScrew {
  readonly axis: IAutoMovieVector3;
  readonly origin: IAutoMovieVector3;
  readonly linear: boolean;
}
