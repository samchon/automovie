/**
 * A coin or disc about its local +Y, spinning on its rim. It starts with the
 * rim's contact at the body's `from`.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionRigidShapeDisc {
  /** A disc. */
  readonly type: "disc";

  /**
   * Metres.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;

  /**
   * Metres.
   *
   * @exclusiveMinimum 0
   */
  readonly thickness: number;

  /**
   * Kilograms.
   *
   * @exclusiveMinimum 0
   */
  readonly mass: number;

  /**
   * The face's first angle to the support as it spins on its rim, degrees.
   *
   * @minimum 0
   * @exclusiveMaximum 90
   */
  readonly tilt: number;

  /** Air viscosity, Pa s; 1.81e-5 when absent, 0 for a spin that never ends. */
  readonly viscosity?: number;
}
