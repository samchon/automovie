/**
 * A flat bar from the part's origin along local `+Y` that may bend toward `-Z`
 * and taper, in straight boxes end to end: a sword's blade, a ski's tip, a
 * hockey stick's foot.
 *
 * Its centre line is the quadratic Bézier curve that leaves the origin along
 * `+Y` and ends `bend` behind it. Each box is as wide as the bar is midway along
 * it. Boxes run from the origin on.
 *
 * Divide the curve parameter into equal steps. Each box spans one chord,
 * centred at its midpoint. The bar defines its own bend and taper.
 */
export interface IAutoMovieModelShapeBar {
  /** Discriminator. */
  type: "bar";

  /**
   * Straight distance between its ends, metres.
   *
   * @exclusiveMinimum 0
   */
  length: number;

  /** Distance of its far end behind the origin, metres; straight when absent. */
  bend?: number;

  /**
   * Size along local X at the origin, metres.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /**
   * Size along local Z at the origin, metres.
   *
   * @exclusiveMinimum 0
   */
  depth: number;

  /**
   * Width and depth at the far end as a share of those at the origin; 1 when
   * absent.
   *
   * @exclusiveMinimum 0
   */
  taper?: number;

  /**
   * Boxes along it. Absent, the fewest whose faces stay within a millimetre of the
   * bent and tapered bar and turn at most 20 degrees from one to the next.
   *
   * @type uint32
   * @minimum 1
   */
  segments?: number;
}
