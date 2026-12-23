/**
 * A change at a reference animal's speed, scaled by mass to a power.
 *
 * @todo Waits for the engine to play a periodic schedule of contacts for any
 *   number of ends. Then that schedule replaces this gait.
 */
export interface IAutoMovieGaitTableMass {
  /** The discriminator. */
  type: "mass";

  /**
   * The reference animal's change speed, metres per second; positive.
   *
   * @exclusiveMinimum 0
   */
  speed: number;

  /**
   * The reference animal's mass, kilograms; positive.
   *
   * @exclusiveMinimum 0
   */
  mass: number;

  /** The scaling exponent on the mass ratio. */
  exponent: number;
}
