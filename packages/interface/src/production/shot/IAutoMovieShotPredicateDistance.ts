import type { IAutoMovieScalarPredicate } from "../scene/IAutoMovieScalarPredicate";
import type { IAutoMovieShotSpatialSelector } from "./IAutoMovieShotSpatialSelector";

/** The `kind: "distance"` variant of `IAutoMovieShotPredicate`. */
export interface IAutoMovieShotPredicateDistance extends IAutoMovieScalarPredicate {
  /**
   * Measure Euclidean distance in meters between two compiled spatial
   * operands.
   */
  kind: "distance";

  /** First spatial operand. */
  from: IAutoMovieShotSpatialSelector;

  /** Second spatial operand. */
  to: IAutoMovieShotSpatialSelector;
}
