/**
 * A body that keeps its attitude and only slides.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionRigidShapeUpright {
  /** A held attitude. */
  readonly type: "upright";
}
