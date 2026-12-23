import type { IAutoMovieMotionHumanFoot } from "../foot/IAutoMovieMotionHumanFoot";
import type { IAutoMovieMotionHumanContactWindow } from "./IAutoMovieMotionHumanContactWindow";

/**
 * A held point named as one of the foot's sole sockets.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanContactWindowNamedSocket
  extends IAutoMovieMotionHumanContactWindow.ISocketSelection {
  /** Discriminant of the named socket. */
  type: "named";

  /** The sole socket that holds its place. */
  name: IAutoMovieMotionHumanFoot.Socket;

  /** Never present: a named socket states no point. */
  point?: never;
}
