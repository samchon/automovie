/** The family's one full closure failed and keeps its thrown error. */
export interface IAutoMovieHumanHeadCanonicalClosureFailed {
  /** The closure failed; this branch retains its thrown error. */
  readonly success: false;
  /** Discriminator of a failed closure. */
  readonly type: "failed";
  /**
   * Original thrown failure retained after the closure attempt; no retry
   * or conversion is implied.
   */
  readonly error: unknown;
}
