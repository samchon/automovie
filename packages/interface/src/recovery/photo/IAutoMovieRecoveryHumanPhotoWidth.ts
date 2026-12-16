import type { AutoMovieRecoveryHumanPhotoSource } from "./AutoMovieRecoveryHumanPhotoSource";

/**
 * The silhouette's horizontal extent at the level and between the edges its
 * `IAutoMovieHumanBodyAnatomy` field defines: across the deltoids for the
 * bideltoid breadth, and the torso's own outline, arms excluded, for the chest,
 * waist and hip measures.
 */
export interface IAutoMovieRecoveryHumanPhotoWidth<Field extends string> {
  /** Breadth or depth measure this width reads. */
  field: Field;

  /** Finite image column of the left edge in pixels. */
  left: number;

  /** Finite image column of the right edge in pixels, right of `left`. */
  right: number;

  /** Who placed the edges. */
  source: AutoMovieRecoveryHumanPhotoSource;
}
