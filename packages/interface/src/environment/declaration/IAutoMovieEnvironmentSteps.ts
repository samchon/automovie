/**
 * The equal steps of a flight, the last one on the upper floor.
 *
 * State the `count`, the `maximumRiser` or both. Without a count the flight takes
 * the fewest steps whose risers keep the limit, as `planStairSizing` of
 * pascalorg/editor `d1a23f1` (`stair-sizing.ts`) does. Every stated limit is
 * checked, and a step outside it is refused with the measured size.
 */
export interface IAutoMovieEnvironmentSteps {
  /**
   * Number of risers.
   *
   * @type uint32
   * @minimum 1
   */
  count?: number;

  /**
   * Greatest riser, metres.
   *
   * @exclusiveMinimum 0
   */
  maximumRiser?: number;

  /**
   * Least riser, metres.
   *
   * @exclusiveMinimum 0
   */
  minimumRiser?: number;

  /**
   * Least going, metres.
   *
   * @exclusiveMinimum 0
   */
  minimumGoing?: number;

  /**
   * Greatest going, metres.
   *
   * @exclusiveMinimum 0
   */
  maximumGoing?: number;
}
