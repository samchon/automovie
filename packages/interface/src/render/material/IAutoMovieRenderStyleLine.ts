import type { IAutoMovieColor } from "../../color/IAutoMovieColor";

/** The outline of a cartoon. */
export interface IAutoMovieRenderStyleLine {
  /**
   * Width on a near subject, as a share of the picture's height. A picture of
   * another size keeps the same look.
   *
   * @exclusiveMinimum 0
   * @maximum 0.02
   */
  width: number;

  /**
   * Width on the subject that the line never passes, metres, so that a far
   * subject is not drowned in its lines.
   *
   * @exclusiveMinimum 0
   */
  stroke: number;

  /**
   * Depth that a body must step by for a line on it, in widths of the line before
   * `stroke` thins it. A smaller one draws finer folds. Where one body lies before another,
   * a quarter of it is enough.
   *
   * @exclusiveMinimum 0
   * @default 1.2
   */
  step?: number;

  /**
   * Angle that a body must turn by at an edge for a line on it, such as at the
   * edge of a box, degrees.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 180
   * @default 70
   */
  crease?: number;

  /**
   * What a line multiplies the colour under it by. Black covers it, and a dark
   * brown keeps a trace of it. Alpha is ignored.
   */
  color: IAutoMovieColor;
}
