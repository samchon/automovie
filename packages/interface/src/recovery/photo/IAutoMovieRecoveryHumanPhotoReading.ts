import type { AutoMovieRecoveryHumanPhotoSource } from "./AutoMovieRecoveryHumanPhotoSource";

/** One photo's reading of a measure in millimetres. */
export interface IAutoMovieRecoveryHumanPhotoReading {
  /**
   * Index of the photo in `IAutoMovieRecoveryHumanPhotoInput.views`.
   *
   * @type uint32
   */
  view: number;

  /** The photo's reading, millimetres. */
  value: number;

  /** The reading less the measure's value, millimetres. */
  residual: number;

  /**
   * `corrected` when a person placed any level or edge the reading uses,
   * including the floor of a height; otherwise `detected`.
   */
  source: AutoMovieRecoveryHumanPhotoSource;
}
