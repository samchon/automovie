/**
 * How the ground returns from a graded area to the relief.
 *
 * Beyond a level verge the slope runs on at a constant rate until it meets the
 * relief, and where several slopes cross, the lowest cut or the highest fill
 * holds, as `earthworking` of r.earthworks `a8662df` (`r.earthworks.py`, its
 * `linear` function) does.
 */
export interface IAutoMovieEnvironmentGrade {
  /**
   * Width kept at the area's height beyond its edge, metres; none when absent.
   *
   * @minimum 0
   */
  margin?: number;

  /**
   * Climb for each metre where the ground was cut away, such as 0.5 for one in
   * two.
   *
   * @exclusiveMinimum 0
   */
  cut: number;

  /**
   * Fall for each metre where the ground was filled up.
   *
   * @exclusiveMinimum 0
   */
  fill: number;
}
