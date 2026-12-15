/** A saved contact observation. */
export interface IAutoMovieRecoverySourcePortReferenceContact {
  /** Saved contact observation address. */
  kind: "contact";

  /** Original saved section index containing this contact. */
  section: number;

  /** Index in that section's recorded contact population. */
  observation: number;
}
