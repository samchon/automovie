import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieConstraintViolation } from "./IAutoMovieConstraintViolation";

/**
 * A measured support contact.
 *
 * @todo Waits for the engine to derive a contact from two shapes and their
 *   materials. Then the contact's shape and its free directions replace this
 *   type.
 */
export interface IAutoMoviePlacedContactCheckedSupportResult {
  /** The contact was measured. */
  readonly type: "measured";

  /** A support contact. */
  readonly kind: "support";

  /** Observed contact point in the support's rigid frame, in metres. */
  readonly local: IAutoMovieVector3;

  /**
   * Signed normal gap in metres. Positive values put the point above its
   * support target.
   */
  readonly gap: number;

  /** Tangential distance from the expected anchor, metres. */
  readonly slip: number;

  /** Findings for exceeded limits. Empty when both limits pass. */
  readonly violations: readonly IAutoMovieConstraintViolation[];
}
