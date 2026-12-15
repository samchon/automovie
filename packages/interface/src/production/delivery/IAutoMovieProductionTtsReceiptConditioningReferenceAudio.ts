/** The `mode: "reference-audio"` variant of `IConditioning`. */
export interface IAutoMovieProductionTtsReceiptConditioningReferenceAudio {
  /** Reference audio conditions the voice. */
  mode: "reference-audio";

  /** `sha256:` digest of the exact reference audio bytes. */
  referenceDigest: string;

  /**
   * Verified transcript of the reference, when the generator was conditioned
   * on one.
   */
  transcript?: string;
}
