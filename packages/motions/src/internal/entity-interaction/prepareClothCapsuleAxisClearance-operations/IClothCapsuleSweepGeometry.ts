import type { IAutoMovieVector3 } from "@automovie/interface";

/** The initial world-axis offsets from the root origin. */
export interface IClothCapsuleSweepGeometry {
  readonly pivot: IAutoMovieVector3;
  readonly a: IAutoMovieVector3;
  readonly b: IAutoMovieVector3;
  readonly linkOffset: IAutoMovieVector3;
}
