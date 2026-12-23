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
   * What a line multiplies the colour under it by. Black covers it, and a dark
   * brown keeps a trace of it. Alpha is ignored.
   */
  color: IAutoMovieColor;
}
