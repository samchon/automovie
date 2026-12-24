import type { IAutoMovieMotionMateContact } from "./IAutoMovieMotionMateContact";
import type { IAutoMovieMotionMateHip } from "./IAutoMovieMotionMateHip";
import type { IAutoMovieMotionMateSegment } from "./IAutoMovieMotionMateSegment";
import type { IAutoMovieMotionMateSocket } from "./IAutoMovieMotionMateSocket";

/**
 * A prop seated where a named frame of it meets a named frame of its holder.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionMovementMate {
  /** The seated prop. */
  readonly type: "mate";

  /** The frames that meet and the room between the bodies. */
  readonly seat:
    | IAutoMovieMotionMateContact
    | IAutoMovieMotionMateHip
    | IAutoMovieMotionMateSegment
    | IAutoMovieMotionMateSocket;
}
