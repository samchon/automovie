import type { IAutoMoviePlacedContinuity } from "./IAutoMoviePlacedContinuity";

/** A continuity relation between two canonical endpoints. */
export interface IAutoMoviePlacedContinuityStepProps
  extends IAutoMoviePlacedContinuity.IPropsBase {
  /** Compare two owner-selected canonical endpoints. */
  readonly kind: "step";

  /**
   * A cut or declared discontinuity excludes the relation. Continuous may
   * include an explicitly required seam.
   */
  readonly boundary: "continuous" | "cut" | "discontinuity" | "unavailable";

  /** Outgoing endpoint. Omitted when this canonical endpoint was not observed. */
  readonly before?: IAutoMoviePlacedContinuity.IEndpoint;

  /**
   * Incoming endpoint. At a required seam it may have the same seconds as
   * before.
   */
  readonly after?: IAutoMoviePlacedContinuity.IEndpoint;

  /**
   * Maximum displacement in metres for this pair. Omission leaves the measure
   * unbounded.
   */
  readonly maxDistance?: number;

  /**
   * Maximum shortest angular separation in radians. Omission leaves the
   * measure unbounded.
   */
  readonly maxAngle?: number;
}
