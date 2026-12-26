import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBoundedSupportSolver } from "./IBoundedSupportSolver";
import type { ILevelFrame } from "./ILevelFrame";

/** What is the same for every group of a call. */
export interface IMassWorld {
  /** Directional programs shared by the outlines in this movement. */
  readonly search?: IBoundedSupportSolver["search"];

  /** Turns the world so that y points against the weight. */
  readonly frame: ILevelFrame;

  /** Free fall in world axes, metres per second squared. */
  readonly gravity: IAutoMovieVector3;

  /** Its size. */
  readonly fall: number;

  /** Greatest error of a place, metres. */
  readonly tolerance: number;

  /** Seconds below which two are one. */
  readonly near: number;

  /** Seconds below which the rounding of two places hides the acceleration between them. */
  readonly fine: number;

  /** Metres below which two places are one. */
  readonly close: number;
}
