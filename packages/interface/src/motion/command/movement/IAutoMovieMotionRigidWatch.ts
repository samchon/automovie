import type { IAutoMovieMotionRigidWatchCrossing } from "./IAutoMovieMotionRigidWatchCrossing";
import type { IAutoMovieMotionRigidWatchToppling } from "./IAutoMovieMotionRigidWatchToppling";

/**
 * What to report about loose bodies.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export type IAutoMovieMotionRigidWatch =
  | IAutoMovieMotionRigidWatchCrossing
  | IAutoMovieMotionRigidWatchToppling;
