import type { IAutoMoviePlacedContinuity } from "./IAutoMoviePlacedContinuity";

/** A required placed transform. */
export interface IAutoMoviePlacedContinuityTransformProps
  extends IAutoMoviePlacedContinuity.IPropsBase {
  /**
   * Admit the supplied raw canonical TRS or report an absent required
   * transform.
   */
  readonly kind: "transform";

  /**
   * Omission means the host cannot determine whether the required record
   * exists.
   */
  readonly observation?: IAutoMoviePlacedContinuity.ITransformObservation;
}
