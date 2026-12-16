import type { IAutoMovieRecoveryHumanPhotoLevel } from "./IAutoMovieRecoveryHumanPhotoLevel";

/**
 * The two levels of the inside leg length, crotch height less the outer ankle
 * point's height (ISO 8559-1 5.7.6), as `IAutoMovieHumanBodyAnatomy.inseam`
 * defines it. Neither level needs the standing surface.
 */
export interface IAutoMovieRecoveryHumanPhotoInseam {
  /** The crotch point's level. */
  crotch: IAutoMovieRecoveryHumanPhotoLevel;

  /** The outer ankle point's level, the lateral malleolus. */
  malleolus: IAutoMovieRecoveryHumanPhotoLevel;
}
