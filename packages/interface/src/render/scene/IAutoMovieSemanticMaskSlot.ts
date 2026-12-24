/** The member of an instance set or of a formation that one entry stands for. */
export interface IAutoMovieSemanticMaskSlot {
  /** Id of the compiled instance set or formation. The owner of the entry tells which of the two. */
  instanceSet: string;

  /** Zero-based deterministic slot index inside that set. */
  index: number;
}
