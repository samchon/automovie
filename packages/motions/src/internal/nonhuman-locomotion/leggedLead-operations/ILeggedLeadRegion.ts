import type { IAutoMovieMotionLegged } from "@automovie/interface";

/** A stretch of the path that bends one way, metres along it. */
export interface ILeggedLeadRegion {
  from: number;
  to: number;
  side: IAutoMovieMotionLegged.Lead;
}
