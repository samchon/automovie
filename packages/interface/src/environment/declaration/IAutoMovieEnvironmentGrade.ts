/**
 * How the ground returns from a graded area to the relief.
 *
 * Beyond a level verge the slope runs on at a constant rate until it meets the
 * relief. Where several cuts cross the lowest holds, and where several fills cross
 * the highest, as with the `linear` function of r.earthworks `a8662df`
 * (`r.earthworks.py`). A cut never crosses a fill, because areas whose slopes
 * would move each other are refused.
 */
export interface IAutoMovieEnvironmentGrade {
  /**
   * Width kept at the area's height beyond its edge, metres; none when absent.
   *
   * @minimum 0
   */
  margin?: number;

  /**
   * Width of a shoulder beyond the area's edge, metres: its inner half is the
   * margin. It stands where `margin` is absent.
   *
   * On a path that states neither, the shoulder is half the path's width, as the
   * paths of `terrainEnvironmentArchetype` of automovie `aae68a6b2c` had it.
   * Elsewhere none when absent.
   *
   * @minimum 0
   */
  shoulder?: number;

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
