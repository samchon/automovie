import type { IAutoMovieScalarPredicate } from "../scene/IAutoMovieScalarPredicate";
import type { IAutoMovieShotSpatialSelector } from "./IAutoMovieShotSpatialSelector";

/** The `kind: "position"` variant of `IAutoMovieShotPredicate`. */
export interface IAutoMovieShotPredicatePosition extends IAutoMovieScalarPredicate {
  /** Sample one world-space coordinate in meters. */
  kind: "position";

  /** Compiled spatial subject. */
  subject: IAutoMovieShotSpatialSelector;

  /** World-space coordinate axis. */
  axis: "x" | "y" | "z";
}
