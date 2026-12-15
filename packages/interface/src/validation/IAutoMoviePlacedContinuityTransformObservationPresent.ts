import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";

/** The required transform record, as found. */
export interface IAutoMoviePlacedContinuityTransformObservationPresent {
  /** The record exists. */
  readonly kind: "present";

  /** Its raw canonical TRS. */
  readonly transform: IAutoMovieTransform;
}
