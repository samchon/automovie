import type { AutoMovieRecoveryHumanPhotoHeightField } from "./AutoMovieRecoveryHumanPhotoHeightField";
import type { IAutoMovieRecoveryHumanPhotoLevel } from "./IAutoMovieRecoveryHumanPhotoLevel";

/**
 * The level of the landmark a height measure names, at the site its
 * `IAutoMovieHumanBodyAnatomy` field defines.
 */
export interface IAutoMovieRecoveryHumanPhotoHeight extends IAutoMovieRecoveryHumanPhotoLevel {
  /** Height measure whose landmark sits at this level. */
  field: AutoMovieRecoveryHumanPhotoHeightField;
}
