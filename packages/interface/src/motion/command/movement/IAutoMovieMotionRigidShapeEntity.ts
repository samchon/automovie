/**
 * The colliders and mass its own entity declares.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionRigidShapeEntity {
  /** The entity's shape. */
  readonly type: "entity";
}
