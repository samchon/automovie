import type { IAutoMovieConstraintViolation } from "./IAutoMovieConstraintViolation";

/** A measured support contact, tagged by `status` and then `kind`. */
export interface IAutoMoviePlacedContactCheckedSupportResult {
  /** The contact was measured. */
  readonly success: true;

  /** A support contact. */
  readonly kind: "support";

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
