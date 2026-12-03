/** The `type: "unsupported"` failure variant of `IResult`. */
export interface IAutoMoviePlacedContinuityResultUnsupported {
  /** The pair was not checked. */
  readonly success: false;

  /** Discriminant: the check does not cover this pair. */
  readonly type: "unsupported";
}
