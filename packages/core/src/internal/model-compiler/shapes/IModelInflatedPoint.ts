import type { IAutoMovieProfilePoint } from "@automovie/interface";

/** A point beside an outline, and how far along the outline it stands. */
export interface IModelInflatedPoint extends IAutoMovieProfilePoint {
  /** Run over the outline from its first corner to the point's foot, metres. */
  readonly run: number;
}
