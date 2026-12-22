import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

/** The rigid motion a prop keeps from its last grip. */
export interface ICarriedMotion {
  /** The prop-local point `velocity` belongs to and the free body turns about; its origin when absent. */
  readonly centre?: Vector;

  /** World metres per second of `centre` at the left limit of the release. */
  readonly velocity: Vector;

  /** World radians per second at the same limit. */
  readonly angular: Vector;
}
