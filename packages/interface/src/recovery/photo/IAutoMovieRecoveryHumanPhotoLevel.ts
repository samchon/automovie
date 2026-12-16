import type { AutoMovieRecoveryHumanPhotoSource } from "./AutoMovieRecoveryHumanPhotoSource";

/** A horizontal level marked on one photo. */
export interface IAutoMovieRecoveryHumanPhotoLevel {
  /** Finite image row in pixels, increasing downward. */
  y: number;

  /** Who placed the level. */
  source: AutoMovieRecoveryHumanPhotoSource;
}
