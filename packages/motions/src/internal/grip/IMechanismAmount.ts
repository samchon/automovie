import type { IAutoMovieMotionHumanDefault } from "@automovie/interface";

/** How far a mechanism goes. */
export interface IMechanismAmount {
  /** The signed amount: metres for a press or a slide, degrees otherwise. */
  amount: number;

  /** The defaults the amount took. */
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[];
}
