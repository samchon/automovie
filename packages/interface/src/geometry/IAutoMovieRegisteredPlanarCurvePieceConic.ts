import type { IAutoMovieRegisteredConicArc } from "./IAutoMovieRegisteredConicArc";

/** A positive-weight quadratic conic with its own local parameter speed. */
export interface IAutoMovieRegisteredPlanarCurvePieceConic extends IAutoMovieRegisteredConicArc {
  /** Selects rational conic evaluation. */
  kind: "conic";
}
