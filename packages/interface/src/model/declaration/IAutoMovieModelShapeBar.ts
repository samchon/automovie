/**
 * A flat bar from the part's origin along local `+Y` that may bend toward `-Z`
 * and taper, in straight boxes end to end: a sword's blade, a ski's tip, a
 * hockey stick's foot.
 *
 * Its centre line is the quadratic Bézier curve that leaves the origin along
 * `+Y` and ends `bend` behind it. Each box is as wide as the bar is midway along
 * it. Boxes run from the origin on.
 *
 * Follows `MakeCable` and `AddCableBody` of MuJoCo 3.3.0 (commit `8de9b4e4e3`,
 * `src/user/user_composite.cc` lines 247-313 and 318-447), which lay one box
 * along every edge of a curve. Its boxes are all equally wide; the steps of
 * `taper` are not from it.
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
   * Boxes along it.
   *
   * @type uint32
   * @minimum 1
   */
  segments: number;
}
