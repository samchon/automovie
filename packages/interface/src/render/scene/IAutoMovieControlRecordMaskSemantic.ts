import type { IAutoMovieSemanticMaskEntry } from "./IAutoMovieSemanticMaskEntry";

/**
 * A segmentation mask whose colours are the attached semantic palette's, so a
 * colour names an entity across rebuilds.
 */
export interface IAutoMovieControlRecordMaskSemantic {
  /** The pass. */
  pass: "mask";

  /** Colours from a semantic palette. */
  kind: "semantic";

  /** The palette's digest, which seals its entries. */
  digest: string;

  /**
   * The palette's entries, each with its exact colour; black is the
   * background.
   */
  entries: IAutoMovieSemanticMaskEntry[];
}
