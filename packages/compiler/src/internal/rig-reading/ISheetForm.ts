import type { IAutoMovieVector3 } from "@automovie/interface";

/** A thin solid as the outline of its middle plane, in the frame of its link. */
export interface ISheetForm {
  /** The point of the middle plane from which the outline counts. */
  readonly origin: IAutoMovieVector3;

  /** Unit direction of the first thread, `x` of the outline. */
  readonly along: IAutoMovieVector3;

  /** Unit direction across it, `z` of the outline. */
  readonly across: IAutoMovieVector3;

  /** Its convex outline, around once. `y` is 0. */
  readonly outline: readonly IAutoMovieVector3[];

  /** Metres. */
  readonly thickness: number;

  /** Square metres. */
  readonly area: number;
}
