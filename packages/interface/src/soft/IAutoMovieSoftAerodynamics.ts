import type { IAutoMovieWind } from "../physics/IAutoMovieWind";

/** The wind on a soft body, felt by each triangle's area and facing. */
export interface IAutoMovieSoftAerodynamics {
  /** The wind. */
  wind: IAutoMovieWind;

  /**
   * The drag coefficient, not negative.
   *
   * @minimum 0
   */
  drag: number;

  /**
   * The lift coefficient, not negative.
   *
   * @minimum 0
   */
  lift: number;

  /** Whether both faces feel the air, as a flag's do. */
  twoSided: boolean;
}
