import type { IAutoMovieMotionHumanPutDownSocket } from "./IAutoMovieMotionHumanPutDownSocket";

export interface IAutoMovieMotionHumanPutDownSavedSocket extends Omit<
  IAutoMovieMotionHumanPutDownSocket,
  "type"
> {
  type?: never;
}
