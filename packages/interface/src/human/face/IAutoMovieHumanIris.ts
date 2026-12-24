/**
 * Colours of one iris before its fibres and its dark edge, for an iris that no word of
 * `AutoMovieHumanIrisColor` names.
 */
export interface IAutoMovieHumanIris {
  /**
   * Colour of the iris, as an sRGB hex `#RRGGBB`.
   *
   * @pattern ^#[0-9A-Fa-f]{6}$
   */
  outer: string;

  /**
   * Colour of the ring around the pupil, as an sRGB hex `#RRGGBB`.
   *
   * @pattern ^#[0-9A-Fa-f]{6}$
   */
  inner: string;
}
