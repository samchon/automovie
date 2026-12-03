/** A contact this check does not cover. */
export interface IAutoMoviePlacedContactUnsupportedResult {
  /** The contact is outside this check. */
  readonly success: false;

  /** Discriminant: the check does not cover this contact. */
  readonly type: "unsupported";
}
