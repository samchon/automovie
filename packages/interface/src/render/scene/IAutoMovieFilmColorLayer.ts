import type { IAutoMovieColor } from "../../color/IAutoMovieColor";

/**
 * A plain colour as one source of a film picture: the black of a fade, the
 * white of a flash or the colour of a slug between two shots.
 */
export interface IAutoMovieFilmColorLayer {
  /** Says that the source is a colour, not a drawn picture. */
  type: "color";

  /**
   * The colour as it is displayed; no exposure or tone curve acts on it. Its
   * alpha is its cover of a transparent picture, and null is opaque.
   */
  color: IAutoMovieColor;

  /**
   * Contribution to the picture, in `[0, 1]`, applied to display bytes.
   *
   * @minimum 0
   * @maximum 1
   */
  weight: number;
}
