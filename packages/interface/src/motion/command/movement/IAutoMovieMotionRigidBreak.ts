import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionMovement } from "./IAutoMovieMotionMovement";

/**
 * A rigid prop replaced by its convex pieces, which publish `fracture`.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionRigidBreak {
  /** The movement whose last body breaks where it then stands. */
  readonly source: IAutoMovieMotionMovement;

  /** The film second it breaks, or a cue, such as `landing`. */
  readonly time: string | number;

  /** The movement that publishes the cue; the source when absent. */
  readonly by?: IAutoMovieMotionMovement;

  /** Points defining its closed convex hull, in model metres. */
  readonly corners: readonly IAutoMovieVector3[];

  /**
   * Distinct sites inside or on the hull that partition it, in piece order.
   *
   * @minItems 2
   */
  readonly sites: readonly IAutoMovieVector3[];

  /**
   * World X and Z rates the pieces leave with, metres per second, in site
   * order; at rest when absent.
   */
  readonly velocities?: readonly Readonly<Pick<IAutoMovieVector3, "x" | "z">>[];

  /** Whether the pieces stay where the prop broke; false when absent. */
  readonly held?: boolean;
}
