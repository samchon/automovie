import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/** A fixed receiving site also constrains spin about the tool axis. */
export interface IGraspDemand extends IAutoMovieMotionHumanActionLaw.IDemand {
  /** Maximum hand-frame rotation error in degrees. */
  attitude?: number;
}
