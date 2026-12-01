import type { IAutoMovieMotionHumanContactWindowPersonRegion } from "./IAutoMovieMotionHumanContactWindowPersonRegion";

export interface IAutoMovieMotionHumanContactWindowSavedPersonRegion extends Omit<
  IAutoMovieMotionHumanContactWindowPersonRegion,
  "type"
> {
  type?: never;
}
