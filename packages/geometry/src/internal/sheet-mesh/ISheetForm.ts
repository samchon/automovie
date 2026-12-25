import type { IAutoMovieVector3 } from "@automovie/interface";

/** A thin convex solid represented by the outline of its middle plane, in its link's frame. */
export interface ISheetForm {
  /** Point of the middle plane from which the outline coordinates are measured. */
  readonly origin: IAutoMovieVector3;

  /** Unit direction of the first thread, `x` of the outline. */
  readonly along: IAutoMovieVector3;

  /** Unit direction across the first thread, `z` of the outline. */
  readonly across: IAutoMovieVector3;

  /** Convex outline in the middle plane, ordered around once with `y` equal to 0. */
  readonly outline: readonly IAutoMovieVector3[];

  /** Thickness across the middle plane, metres. */
  readonly thickness: number;

  /** Area of the outline, square metres. */
  readonly area: number;
}
