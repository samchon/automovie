/**
 * A cost that grows with the square of the distance from the rest value.
 *
 * It is what was measured where people rated how unwelcome a pose is: leaning
 * back costs a multiple of leaning forward, so each side has its own number.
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
