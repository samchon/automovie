import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILevelFrame } from "./ILevelFrame";

/** What is the same for every group of a call. */
export interface IMassWorld {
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

  /** Metres below which two places are one. */
  readonly close: number;
}
