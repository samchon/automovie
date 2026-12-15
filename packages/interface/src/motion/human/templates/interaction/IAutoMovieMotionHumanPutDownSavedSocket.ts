import type { IAutoMovieMotionHumanPutDownSocket } from "./IAutoMovieMotionHumanPutDownSocket";

/**
 * {@link IAutoMovieMotionHumanPutDownSocket} as saved before its `type` tag.
 */
export interface IAutoMovieMotionHumanPutDownSavedSocket extends Omit<
  IAutoMovieMotionHumanPutDownSocket,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
