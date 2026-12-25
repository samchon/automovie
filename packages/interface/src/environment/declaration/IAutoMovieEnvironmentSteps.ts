/**
 * The steps of a flight, the last one on the upper floor.
 *
 * State the `count`, the `maximumRiser` or both for steps of one height, and the
 * `rises` for steps that differ. Without either count the flight takes
 * the fewest steps whose risers keep the limit, as `planStairSizing` of
 * pascalorg/editor `d1a23f1` (`stair-sizing.ts`) does. Every stated limit is
 * checked, and a flight outside it is laid with a finding that gives the measured
 * size.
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
   * Height of each step from the lowest one up, metres, where they differ, such as the
   * worn steps of a temple or a low last one. They count the steps, so `count` is not
   * read beside them.
   *
   * Where they do not add up to the climb, all are stretched alike and a finding gives
   * both heights.
   *
   * @minItems 1
   */
  rises?: readonly number[];

  /**
   * Fewest risers that one flight may take, such as the 2 of a stair product.
   * None when absent.
   *
   * @type uint32
   * @minimum 1
   */
  minimumCount?: number;

  /**
   * Most risers that one flight may take before a landing joins two flights,
   * such as the 20 of a stair product. None when absent.
   *
   * @type uint32
   * @minimum 1
   */
  maximumCount?: number;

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
