import type { IAutoMovieMotionHumanDefault } from "@automovie/interface";

/** The admitted height in metres and the default used to choose it. */
export interface IPickUpLift {
  height: number;
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[];
}
