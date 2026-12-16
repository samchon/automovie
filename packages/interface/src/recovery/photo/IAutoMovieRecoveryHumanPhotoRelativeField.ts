import type { AutoMovieRecoveryHumanPhotoField } from "./AutoMovieRecoveryHumanPhotoField";
import type { IAutoMovieRecoveryHumanPhotoRatio } from "./IAutoMovieRecoveryHumanPhotoRatio";

/**
 * A measure no photo scales, known only relative to stature.
 *
 * It gives the measure no millimetre value: a stature from a reference or the
 * caller turns each ratio into one.
 */
export interface IAutoMovieRecoveryHumanPhotoRelativeField {
  /** Stature-relative discriminant. */
  type: "relative";

  /** The measure; never `stature`, whose ratio is one by definition. */
  field: Exclude<AutoMovieRecoveryHumanPhotoField, "stature">;

  /**
   * Unscaled photos' ratios in photo order.
   *
   * @minItems 1
   */
  ratios: IAutoMovieRecoveryHumanPhotoRatio[];
}
