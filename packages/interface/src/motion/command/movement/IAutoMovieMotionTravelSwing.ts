/**
 * A hung seat swinging between turning points, at rest at each. The swing
 * publishes its `swing` cycle and a `turn<k>` cue at each turning point after
 * the first.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionTravelSwing {
  /** The pumped or free swing. */
  readonly type: "swing";

  /** The revolute link the seat hangs on. */
  readonly link: string;

  /**
   * Pivot to the occupied centre of mass, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly length: number;

  /** The angle at the first turning point, degrees. */
  readonly start: number;

  /** The film second of the first turning point. */
  readonly epoch: number;

  /**
   * Half swings after it.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly halves: number;

  /** The first half swings pumped, at most `halves`. */
  readonly pumps: number;

  /** The amplitude each pumped half swing adds, degrees. */
  readonly increment: number;

  /** Greatest amplitude, degrees. */
  readonly limit: number;
}
