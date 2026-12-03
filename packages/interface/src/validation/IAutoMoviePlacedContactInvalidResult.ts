import type { IAutoMovieConstraintViolation } from "./IAutoMovieConstraintViolation";

/** A contact whose inputs or measured quantities could not be represented. */
export interface IAutoMoviePlacedContactInvalidResult {
  /** The contact could not be measured. */
  readonly success: false;

  /** Discriminant: inputs or measurements were not representable. */
  readonly type: "invalid";

  /** Findings for malformed inputs or unrepresentable measured quantities. */
  readonly violations: readonly IAutoMovieConstraintViolation[];
}
