import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/**
 * A foot's timed windows and contact labels.
 */
export interface ITimed {
  /**
   * The foot's windows, timed by its contact runs.
   */
  windows: IAutoMovieMotionHumanContactWindow[];

  /**
   * Whether each sample is in contact.
   */
  labels: boolean[];
}
