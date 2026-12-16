import type { AutoMovieRecoveryHumanPhotoBreadthField } from "./AutoMovieRecoveryHumanPhotoBreadthField";
import type { AutoMovieRecoveryHumanPhotoDepthField } from "./AutoMovieRecoveryHumanPhotoDepthField";
import type { AutoMovieRecoveryHumanPhotoHeightField } from "./AutoMovieRecoveryHumanPhotoHeightField";

/**
 * `IAutoMovieHumanBodyAnatomy` measure that front and side photos can set.
 *
 * Girths and spinal angles are absent: a silhouette's width does not determine
 * them, so the Human resolver derives them.
 */
export type AutoMovieRecoveryHumanPhotoField =
  | AutoMovieRecoveryHumanPhotoHeightField
  | "inseam"
  | AutoMovieRecoveryHumanPhotoBreadthField
  | AutoMovieRecoveryHumanPhotoDepthField;
