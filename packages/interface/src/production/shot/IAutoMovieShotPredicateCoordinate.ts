import type { IAutoMovieCoordinateReference } from "../../staging/term/IAutoMovieCoordinateReference";
import type { IAutoMovieScalarPredicate } from "../scene/IAutoMovieScalarPredicate";

/** The `kind: "coordinate"` variant of `IAutoMovieShotPredicate`. */
export interface IAutoMovieShotPredicateCoordinate
  extends IAutoMovieScalarPredicate, IAutoMovieCoordinateReference {
  /** Compare the value of a joint, share or channel in the unit that its rig states. */
  kind: "coordinate";
}
