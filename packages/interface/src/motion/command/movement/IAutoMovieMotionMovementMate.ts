import type { IAutoMovieMotionMateHip } from "./IAutoMovieMotionMateHip";
import type { IAutoMovieMotionMateSocket } from "./IAutoMovieMotionMateSocket";

/** A prop seated where a named frame of it meets a named frame of its holder. */
export interface IAutoMovieMotionMovementMate {
  /** The seated prop. */
  readonly type: "mate";

  /** The frames that meet and the room between the bodies. */
  readonly seat: IAutoMovieMotionMateHip | IAutoMovieMotionMateSocket;
}
