import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * One artificial source, a point radiating equally in every direction.
 *
 * `AutoMovieCoreAnalysis.daylight` adds `I * max(0, dot(n, d)) / r^2` at each
 * workplane point unless a solid stands between the fitting and the point. A
 * fitting within 1e-12 m of a sample point contributes nothing there and raises
 * one `luminaire-on-workplane` warning per fitting.
 */
export interface IAutoMovieAnalysisLuminaire {
  /** Stable luminaire identity, unique among the request's luminaires. */
  id: string;

  /** World position in metres; every axis finite. */
  position: IAutoMovieVector3;

  /**
   * Luminous intensity in candela, equal in every direction; finite, at or
   * above zero.
   *
   * @minimum 0
   */
  intensity: number;
}
