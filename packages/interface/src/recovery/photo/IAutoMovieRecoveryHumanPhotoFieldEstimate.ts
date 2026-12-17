import type { IAutoMovieRecoveryHumanPhotoMeasuredField } from "./IAutoMovieRecoveryHumanPhotoMeasuredField";
import type { IAutoMovieRecoveryHumanPhotoRelativeField } from "./IAutoMovieRecoveryHumanPhotoRelativeField";
import type { IAutoMovieRecoveryHumanPhotoSuppliedField } from "./IAutoMovieRecoveryHumanPhotoSuppliedField";
import type { IAutoMovieRecoveryHumanPhotoUnresolvedField } from "./IAutoMovieRecoveryHumanPhotoUnresolvedField";

/**
 * What the photos establish about one measure, discriminated by whether it
 * carries millimetres, ratios or nothing.
 */
export type IAutoMovieRecoveryHumanPhotoFieldEstimate =
  | IAutoMovieRecoveryHumanPhotoSuppliedField
  | IAutoMovieRecoveryHumanPhotoMeasuredField
  | IAutoMovieRecoveryHumanPhotoRelativeField
  | IAutoMovieRecoveryHumanPhotoUnresolvedField;
