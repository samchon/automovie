import type { IAutoMovieRecoveryHumanPhotoHeight } from "./IAutoMovieRecoveryHumanPhotoHeight";
import type { IAutoMovieRecoveryHumanPhotoInseam } from "./IAutoMovieRecoveryHumanPhotoInseam";
import type { IAutoMovieRecoveryHumanPhotoLevel } from "./IAutoMovieRecoveryHumanPhotoLevel";
import type { IAutoMovieRecoveryHumanPhotoReference } from "./IAutoMovieRecoveryHumanPhotoReference";
import type { IAutoMovieRecoveryHumanPhotoWidth } from "./IAutoMovieRecoveryHumanPhotoWidth";

/**
 * One photo of a person standing in the anthropometric posture, with the
 * observations marked on it.
 *
 * Observations a photo cannot see, such as an occluded landmark, are omitted.
 * The photo is read as an orthographic projection at one scale: a person far
 * from a level camera keeps the perspective error of every reading small.
 */
export interface IAutoMovieRecoveryHumanPhotoViewBase<
  Type extends string,
  Field extends string,
> {
  /** Direction the person faces the camera. */
  type: Type;

  /** Known length on the photo that sets its own scale. */
  reference?: IAutoMovieRecoveryHumanPhotoReference;

  /** Standing surface under the soles, the zero of every height. */
  floor?: IAutoMovieRecoveryHumanPhotoLevel;

  /** Landmark levels, at most one per field. */
  heights: IAutoMovieRecoveryHumanPhotoHeight[];

  /** Crotch and outer ankle levels. */
  inseam?: IAutoMovieRecoveryHumanPhotoInseam;

  /** Silhouette widths, at most one per field. */
  widths: IAutoMovieRecoveryHumanPhotoWidth<Field>[];
}
