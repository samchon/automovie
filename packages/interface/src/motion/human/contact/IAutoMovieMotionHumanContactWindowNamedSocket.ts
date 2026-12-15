import type { IAutoMovieMotionHumanContactWindow } from "./IAutoMovieMotionHumanContactWindow";
import type { IAutoMovieMotionHumanFoot } from "../foot/IAutoMovieMotionHumanFoot";

/** A held point named as one of the foot's sole sockets. */
export interface IAutoMovieMotionHumanContactWindowNamedSocket
  extends IAutoMovieMotionHumanContactWindow.ISocketSelection {
  /** Discriminant of the named socket. */
  type: "named";

  /** The sole socket that holds its place. */
  name: IAutoMovieMotionHumanFoot.Socket;

  /** Never present: a named socket states no point. */
  point?: never;
}
