/**
 * Authorable melanocytic nevi (moles and beauty marks) over the whole skin;
 * counts and sizes are artistic conventions, not clinical population
 * statistics.
 */
export interface IAutoMovieHumanMoles {
  /**
   * Expected number of marks over the whole body, 0 to 200; palms, soles and
   * lips take none.
   *
   * Accepted range [0, 200].
   */
  count: number;

  /**
   * Largest mark diameter in rest-surface millimetres, 1 to 6; diameters spread
   * down to a third of it.
   *
   * Accepted range [1, 6].
   */
  diameterMm: number;

  /**
   * Pigment coverage from invisible (0) to a dark brown mark (1).
   *
   * Accepted range [0, 1].
   */
  contrast: number;
}
