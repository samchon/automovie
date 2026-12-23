/**
 * Publish `topple:<body>` when a standing body is down for good.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionRigidWatchToppling {
  /** A standing body that falls. */
  readonly type: "toppling";

  /** The bodies watched, each upright on its base with +Y along its axis. */
  readonly bodies: readonly string[];
}
