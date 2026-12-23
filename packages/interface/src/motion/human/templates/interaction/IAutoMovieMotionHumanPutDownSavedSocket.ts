import type { IAutoMovieMotionHumanPutDownSocket } from "./IAutoMovieMotionHumanPutDownSocket";

/**
 * {@link IAutoMovieMotionHumanPutDownSocket} as saved before its `type` tag.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanPutDownSavedSocket extends Omit<
  IAutoMovieMotionHumanPutDownSocket,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
