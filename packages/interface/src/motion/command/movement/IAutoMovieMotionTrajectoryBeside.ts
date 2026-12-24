import type { IAutoMovieMotionMovement } from "./IAutoMovieMotionMovement";

/**
 * The place kept beside another moving entity, such as a foal at heel.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionTrajectoryBeside {
  /** A place beside a leader. */
  readonly type: "beside";

  /** The movement whose last body leads. */
  readonly leader: IAutoMovieMotionMovement;

  /** Metres from the leader, on the axes of `frame`. */
  readonly offset: Readonly<Record<"x" | "z", number>>;

  /**
   * `leader` reads the offset on the leader's own path, `x` to its left and `z`
   * ahead. `world` reads it on the world's axes, so the place stays on the same
   * side when the leader turns back. `leader` when absent.
   */
  readonly frame?: "leader" | "world";

  /**
   * How it turns back with the leader; it rides the leader's curve when absent.
   */
  readonly reversal?: {
    /**
     * The feet it stops and turns on, toward the leader.
     *
     * @minItems 1
     */
    readonly about: readonly string[];

    /** The links that start the turn, before any foot steps; none when empty. */
    readonly leads: readonly string[];
  };

  /**
   * Seconds it answers the leader late; none when absent.
   *
   * @minimum 0
   */
  readonly delay?: number;
}
