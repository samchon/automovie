/** Publish `topple:<body>` when a standing body is down for good. */
export interface IAutoMovieMotionRigidWatchToppling {
  /** A standing body that falls. */
  readonly type: "toppling";

  /** The bodies watched, each upright on its base with +Y along its axis. */
  readonly bodies: readonly string[];
}
