import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Point and partials of a bicubic patch at one parameter pair. */
export interface IBicubicJet64 {
  /** In the unit of the controls. */
  position: AutoMovieVector3Tuple;

  /** Rate along each row of controls, per chart unit of `u`. */
  uPartial: AutoMovieVector3Tuple;

  /** Rate across the rows, per chart unit of `v`. */
  vPartial: AutoMovieVector3Tuple;
}
