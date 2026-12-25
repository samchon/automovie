import type { IAutoMovieColor } from "../color/IAutoMovieColor";

/**
 * A picture that a light throws along its own -Z, as a slide or a window with
 * bars does. Its pixels are square and it fades from one to the next. No light
 * goes past its edge.
 */
export interface IAutoMovieLightPicture {
  /**
   * Angle in degrees from the axis to the middle of the upper edge.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 90
   */
  halfAngle: number;

  /**
   * Pixels in a row.
   *
   * @minimum 1
   * @multipleOf 1
   */
  columns: number;

  /**
   * Linear colours that multiply the light, row by row from the upper left as the
   * light sees them.
   */
  colors: readonly IAutoMovieColor[];
}
