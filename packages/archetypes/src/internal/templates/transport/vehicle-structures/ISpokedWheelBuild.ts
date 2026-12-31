/**
 * How a spoked wheel is built, metres: a tyre round a rim, held to a hub by
 * spokes at equal turns.
 *
 * @template Measure A number, or a number bound to a family's dimensions.
 */
export interface ISpokedWheelBuild<Measure = number> {
  /** Width of the tyre and of the rim along the axle. */
  width: Measure;

  /** Depth of the tyre from its tread to the rim. */
  tyre: Measure;

  /** Depth of the rim under the tyre. */
  rim: Measure;

  /** Radius of the hub, more than the axle's. */
  hub: Measure;

  /** Length of the hub along the axle. */
  hubLength: Measure;

  /** Radius of the axle the hub turns on, less than the hub's. */
  axle: Measure;

  /** Radius of a spoke. */
  spoke: Measure;

  /**
   * How many spokes.
   *
   * @type uint32
   * @minimum 3
   */
  spokes: number;
}
