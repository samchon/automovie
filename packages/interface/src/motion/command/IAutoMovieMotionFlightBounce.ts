/**
 * Impact policy for a spherical body with no incoming spin.
 *
 * @todo Waits for the engine to move any free body under declared forces and
 *   contacts. Then that motion of a free body replaces this type.
 */
export interface IAutoMovieMotionFlightBounce {
  /**
   * Outgoing to incoming normal speed ratio in the surface frame.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly restitution: number;

  /**
   * Coulomb friction coefficient.
   *
   * @minimum 0
   */
  readonly friction: number;

  /**
   * Moment of inertia divided by mass times squared radius.
   * A thin spherical shell attains the upper bound for spherical symmetry.
   *
   * @exclusiveMinimum 0
   * @maximum 0.6666666666666666
   */
  readonly gyration: number;
}
