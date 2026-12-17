import type { AutoMovieRecoveryHumanPhotoField } from "./AutoMovieRecoveryHumanPhotoField";
import type { IAutoMovieRecoveryHumanPhotoReading } from "./IAutoMovieRecoveryHumanPhotoReading";

/**
 * A measure read in millimetres on scaled photos.
 *
 * The value is the mean of the readings, the least-squares value of repeated
 * measurements of one quantity; each residual shows how far a photo
 * disagrees.
 */
export interface IAutoMovieRecoveryHumanPhotoMeasuredField {
  /** Measured-value discriminant. */
  type: "measured";

  /** The measure. */
  field: AutoMovieRecoveryHumanPhotoField;

  /** The measured value, millimetres. */
  value: number;

  /**
   * Scaled photos' readings in photo order.
   *
   * @minItems 1
   */
  readings: IAutoMovieRecoveryHumanPhotoReading[];
}
