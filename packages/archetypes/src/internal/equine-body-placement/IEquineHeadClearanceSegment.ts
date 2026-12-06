import type { IAutoMovieVector3 } from "@automovie/interface";

/** A displayed bar's axis and radius, in model-space metres. */
export interface IEquineHeadClearanceSegment {
  /** The part id. */
  id: string;

  /** The axis's start. */
  from: IAutoMovieVector3;

  /** The axis's end. */
  to: IAutoMovieVector3;

  /** The bar's radius. */
  radius: number;
}
