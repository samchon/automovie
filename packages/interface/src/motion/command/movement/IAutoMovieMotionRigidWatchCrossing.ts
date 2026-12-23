import type { IAutoMovieMotionRigidAperture } from "./IAutoMovieMotionRigidAperture";
import type { IAutoMovieMotionRigidPocket } from "./IAutoMovieMotionRigidPocket";

/**
 * Publish `cross:<body>:<mouth>` when a whole body has passed a mouth.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionRigidWatchCrossing {
  /** A body through a mouth. */
  readonly type: "crossing";

  /** The bodies watched. */
  readonly bodies: readonly string[];

  /** Bed pockets or prop apertures, in declaration order. */
  readonly mouths: readonly (IAutoMovieMotionRigidPocket | IAutoMovieMotionRigidAperture)[];
}
