import type { IAutoMovieMotionHumanPutDownWorld } from "./IAutoMovieMotionHumanPutDownWorld";

export interface IAutoMovieMotionHumanPutDownSavedWorld extends Omit<
  IAutoMovieMotionHumanPutDownWorld,
  "type"
> {
  type?: never;
}
