/** No response was consumed, with the path class and the reason. */
export interface IAutoMovieProductionAcousticResponseUnavailable {
  /** Response could not be claimed or was not evaluated. */
  success: false;

  /**
   * `unsupported` when the response could not be claimed, `not-run` when it
   * was not evaluated.
   */
  type: "unsupported" | "not-run";

  /** Path classification, or null when room binding itself was unavailable. */
  path: "outdoor" | "same-room" | "different-room" | null;

  /** Non-blank reason no response was consumed. */
  reason: string;
}
