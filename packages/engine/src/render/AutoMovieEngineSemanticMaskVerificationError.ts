import type { AutoMovieSemanticMaskVerificationErrorReason } from "@automovie/interface";

/**
 * A typed refusal carried from the semantic-mask verifier to its callers.
 *
 * The verifier refuses for three distinguishable reasons and the receipt
 * consumer has to tell them apart without reading prose, so the reason travels
 * on the error itself. That only works while there is one class: an error
 * carries the identity of the constructor that made it, so a second copy of
 * this declaration would make `instanceof` false for every error the verifier
 * actually throws, and every refusal would read as an unrelated exception.
 */
export class AutoMovieEngineSemanticMaskVerificationError extends Error {
  /** Create a refusal with its classified reason and message. */
  public constructor(
    /** Why the payload was refused, as receipts classify it. */
    public readonly reason: AutoMovieSemanticMaskVerificationErrorReason,
    message: string,
  ) {
    super(message);
  }
}
