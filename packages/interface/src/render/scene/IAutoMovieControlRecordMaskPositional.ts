/**
 * A segmentation mask coloured by top-level scene child position, readable as
 * coverage and silhouette but not as identity.
 */
export interface IAutoMovieControlRecordMaskPositional {
  /** The pass. */
  pass: "mask";

  /** Colours by child index. */
  kind: "positional";
}
