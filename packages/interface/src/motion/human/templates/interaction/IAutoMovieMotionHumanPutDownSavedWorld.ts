import type { IAutoMovieMotionHumanPutDownWorld } from "./IAutoMovieMotionHumanPutDownWorld";

/** {@link IAutoMovieMotionHumanPutDownWorld} as saved before its `type` tag. */
export interface IAutoMovieMotionHumanPutDownSavedWorld extends Omit<
  IAutoMovieMotionHumanPutDownWorld,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
