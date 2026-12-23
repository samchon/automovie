/**
 * A cost that grows with the square of the distance from the rest value.
 *
 * It is the form in which the discomfort of a pose was measured. One side of the
 * rest costs a multiple of the other, so each side has its own number.
 */
export interface IAutoMovieRigComfortSquare {
  /** The variant. */
  readonly type: "square";

  /**
   * Cost for each squared radian below the rest value, or for each squared metre
   * of a slide.
   *
   * @minimum 0
   */
  readonly below: number;

  /**
   * The same above the rest value.
   *
   * @minimum 0
   */
  readonly above: number;
}
