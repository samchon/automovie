import type { IAutoMovieMotionHumanBallPlay } from "@automovie/interface";

/**
 * An event's first film second.
 */
export function start(event: IAutoMovieMotionHumanBallPlay.IEvent): number {
  return event.kind === "hold" ? event.start : event.time;
}
