/** The `type: "excluded"` failure variant of `IResult`. */
export interface IAutoMoviePlacedContinuityResultExcluded {
  /** The pair was not checked. */
  readonly success: false;

  /** Discriminant: the pair is intentionally excluded from the check. */
  readonly type: "excluded";
}
