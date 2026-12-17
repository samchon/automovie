import type { AutoMovieRecoveryHumanPhotoSource } from "./AutoMovieRecoveryHumanPhotoSource";

/** One unscaled photo's reading of a measure as a fraction of stature. */
export interface IAutoMovieRecoveryHumanPhotoRatio {
  /**
   * Index of the photo in `IAutoMovieRecoveryHumanPhotoInput.views`.
   *
   * @type uint32
   */
  view: number;

  /**
   * The reading over the same photo's vertex-to-floor span, a unitless
   * fraction of stature.
   *
   * @exclusiveMinimum 0
   */
  ratio: number;

  /**
   * `corrected` when a person placed any level or edge the ratio uses,
   * including the vertex and floor; otherwise `detected`.
   */
  source: AutoMovieRecoveryHumanPhotoSource;
}
