import type { IAutoMovieHumanBodyAnatomy } from "../../human/body/IAutoMovieHumanBodyAnatomy";
import type { AutoMovieRecoveryHumanPhotoField } from "./AutoMovieRecoveryHumanPhotoField";
import type { IAutoMovieRecoveryPhotoEstimate } from "./IAutoMovieRecoveryPhotoEstimate";

/** Editable body measures of one person, read from photos. */
export interface IAutoMovieRecoveryHumanPhotoMeasurement {
  /**
   * The supplied and measured millimetre values only, ready for
   * `IAutoMovieHumanBodyParameters.anatomy`, where the Human resolver derives
   * every omitted measure.
   */
  anatomy: IAutoMovieHumanBodyAnatomy;

  /** Each measure photos can set, once, with its readings and residuals. */
  fields: IAutoMovieRecoveryPhotoEstimate<AutoMovieRecoveryHumanPhotoField>[];

  /**
   * Every `IAutoMovieHumanBodyAnatomy` field `anatomy` omits, in its
   * declaration order: the values the Human resolver supplies by default.
   */
  defaulted: (keyof IAutoMovieHumanBodyAnatomy)[];
}
