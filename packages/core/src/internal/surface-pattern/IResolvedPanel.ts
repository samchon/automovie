import type {
  IAutoMoviePatternPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * One panel's approximate orthonormal world basis and developed anchor.
 */
export interface IResolvedPanel {
  /*
   * Face-local metre point origin sits at.
   */
  anchor: IAutoMoviePatternPoint;

  /*
   * World point the panel is measured from.
   */
  origin: IAutoMovieVector3;

  /*
   * Unit world direction of the panel's U axis.
   */
  u: IAutoMovieVector3;

  /*
   * Unit world direction of the panel's V axis.
   */
  v: IAutoMovieVector3;

  /*
   * Computed world face normal, `u × v`, under the approximate frame checks.
   */
  normal: IAutoMovieVector3;
}
