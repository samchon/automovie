import type { IAutoMovieRecoveryHumanPhotoReading } from "./IAutoMovieRecoveryHumanPhotoReading";

/**
 * The stature the caller supplied, checked against every photo that measures
 * it by its own reference.
 */
export interface IAutoMovieRecoveryHumanPhotoSuppliedField {
  /** Supplied-value discriminant. */
  type: "supplied";

  /** The only measure a caller supplies. */
  field: "stature";

  /** The supplied stature, millimetres. */
  value: number;

  /** Referenced photos' readings, each with its residual from `value`. */
  readings: IAutoMovieRecoveryHumanPhotoReading[];
}
