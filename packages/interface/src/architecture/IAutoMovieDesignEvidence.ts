/**
 * One authored citation from a normalized design element to the observation it
 * was decided from.
 *
 * The arrow points from design to evidence, never back. The author states which
 * reading was chosen and why it beat the recorded alternatives; the observation
 * itself is left exactly as it was read.
 *
 * A citation may name an unsettled or withheld candidate. Explicit Engine
 * validateDesignEvidence checks subject/rationale text, cited
 * documents/candidates and duplicate triples; declaring the citation does not
 * invoke that validator.
 */
export interface IAutoMovieDesignEvidence {
  /**
   * Normalized design element, space, or boundary id this citation justifies.
   *
   * Only checked for being non-blank; no gate resolves it against the ids the
   * compiled buildings publish.
   */
  subject: string;

  /** Design-reference document id; it must resolve. */
  document: string;

  /**
   * Candidate ids cited as the basis of the authored decision; at least one,
   * each a candidate of {@link document}.
   *
   * @minItems 1
   */
  candidates: string[];

  /** Non-blank reason the author chose this reading over the alternatives. */
  rationale: string;
}
