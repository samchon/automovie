import type { IAutoMovieVector2 } from "@automovie/interface";

/** A point of a meridian that may go round an ellipse: its radius along X and its height. */
export interface ITurnedPoint extends IAutoMovieVector2 {
  /** Its radius along Z, zero where the one along X is. As that one when absent. */
  readonly z?: number;
}
