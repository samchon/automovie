import type { IAutoMovieConstraintViolation } from "./IAutoMovieConstraintViolation";

/** A measured grip contact, tagged by `status` and then `kind`. */
export interface IAutoMoviePlacedContactCheckedGripResult {
  /** The contact was measured. */
  readonly success: true;

  /** A grip contact. */
  readonly kind: "grip";

  /** Position separation from the expected offset, metres. */
  readonly distance: number;

  /** Shortest orientation separation in radians. */
  readonly angle: number;

  /** Findings for exceeded limits. Empty when both limits pass. */
  readonly violations: readonly IAutoMovieConstraintViolation[];
}
