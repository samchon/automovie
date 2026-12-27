/**
 * Which parts of a model may lie in one another as it is built and with each of its
 * joints at an end of its range, such as a pin in its bushing or a leg let into a seat.
 *
 * Two parts that overlap where no fit names both, or deeper than each fit that names them
 * states, are drawn as they stand, and a finding names them. Parts that only touch need none.
 */
export interface IAutoMovieModelFit {
  /** The parts, at least two. Any two of them may overlap. */
  readonly parts: readonly string[];

  /**
   * The greatest depth to which one lies in another, metres, where a deeper overlap would be
   * a fault that is seen. Absent, the parts are joined, and nothing asks how deep they lie.
   *
   * @minimum 0
   */
  readonly depth?: number;
}
