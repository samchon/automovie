import {
  IAutoMovieBuiltEnvironment,
  IAutoMoviePropBox,
  IAutoMoviePropSpec,
  IAutoMovieStageSetPiece,
} from "@automovie/interface";

/**
 * A sound prop with the one piece staging it and its measured world occupancy,
 * retained only during this validation call.
 */
export interface IStagedProp {
  /**
   * Borrowed registry spec whose forging and unique staging join passed.
   */
  prop: IAutoMoviePropSpec;

  /**
   * Original registry position used to address every geometry finding.
   */
  index: number;

  /**
   * The unique borrowed set piece placing this spec's model.
   */
  piece: IAutoMovieStageSetPiece;

  /**
   * Admitted occupied environment, or null when no unique in-space join exists.
   */
  located: IAutoMovieBuiltEnvironment | null;

  /**
   * World-axis-aligned box in metres, measured once for all geometry checks.
   */
  occupancy: IAutoMoviePropBox;
}
