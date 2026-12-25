/** What a drawn layer must state to be mixed into a film picture. */
export interface IAutoMovieFilmBeautyLayer {
  /**
   * Sampled contribution in `[0, 1]`, applied in linear light.
   *
   * @minimum 0
   * @maximum 1
   */
  weight: number;
}
