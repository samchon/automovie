import type { IAutoMovieMotionHumanDefault } from "@automovie/interface";

import type { Posture } from "./Posture";

/**
 * The borne body's lift and the default it read.
 */
export interface ILift {
  posture: Posture;
  use: IAutoMovieMotionHumanDefault.IUse;
}
