/**
 * Where a plant can stand, by what is measured at its foot. A measure that is not
 * stated is not asked for.
 *
 * It says nothing of a name: ivy on a wall, moss under a ledge, a reed in a pond and
 * a tree on a hillside differ by these numbers alone.
 */
export interface IAutoMoviePlantingFooting {
  /**
   * Angle between the outward normal of what carries the plant and up, degrees from
   * 0, level ground, over 90, a wall, to 180, the underside of a ceiling.
   */
  slope?: IAutoMoviePlantingFooting.IRange;

  /**
   * Depth of the water over the foot, metres; 0 where there is none. When absent on a
   * terrain, the plant keeps out of every water.
   */
  depth?: IAutoMoviePlantingFooting.IRange;

  /**
   * Height over the foot from which the plant stays dry, metres of the plant's own
   * form, so that it grows with the height of each plant. The water at the foot is no
   * deeper than this.
   *
   * @minimum 0
   */
  dry?: number;
}

export namespace IAutoMoviePlantingFooting {
  /** Two bounds, both allowed, degrees or metres as the field says. */
  export interface IRange {
    /**
     * The least.
     *
     * @minimum 0
     */
    least: number;

    /**
     * The most, no less than `least`.
     *
     * @minimum 0
     */
    most: number;
  }
}
