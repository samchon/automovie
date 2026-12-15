/** The `kind: "refusal"` variant of `Event`. */
export interface IAutoMovieConstructionSplitBandTraceEventRefusal {
  /** Discriminator: the band was refused. */
  kind: "refusal";

  /**
   * The stage that refused: the rails' correspondence, the column build, the
   * common factor, the local field, or publication.
   */
  stage: "correspondence" | "columns" | "common" | "local" | "publication";

  /** Why the band was refused. */
  reason: string;

  /** The local pass that refused, or null outside the local stage. */
  pass: number | null;
}
