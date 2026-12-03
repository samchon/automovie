import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

/** The socket and seconds of one native walk's bearing phase. */
export interface IHumanWalkBearing {
  start: number;
  end: number;
  socket: IAutoMovieMotionHumanFoot.Socket;
}
