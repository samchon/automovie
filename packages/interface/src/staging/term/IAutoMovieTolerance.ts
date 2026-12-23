/**
 * The greatest error that still counts as met.
 *
 * Lengths and turns are judged apart and never added. A measure in another
 * unit states its own tolerance beside it.
 */
export interface IAutoMovieTolerance {
  /**
   * Greatest error of a length or a place, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly distance: number;

  /**
   * Greatest error of a direction or a turn, degrees.
   *
   * @exclusiveMinimum 0
   */
  readonly angle: number;

  /**
   * Greatest error of an instant, seconds.
   *
   * @exclusiveMinimum 0
   */
  readonly time: number;
}
