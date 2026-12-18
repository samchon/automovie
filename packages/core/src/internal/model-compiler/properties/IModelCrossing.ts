import type { IAutoMovieVector3 } from "@automovie/interface";

/** Where a line crosses a solid's surface. */
export interface IModelCrossing {
  /** Metres along the line from its point, negative behind it. */
  readonly along: number;

  /** Outward unit normal of the surface crossed, in the solid's frame. */
  readonly normal: IAutoMovieVector3;
}
