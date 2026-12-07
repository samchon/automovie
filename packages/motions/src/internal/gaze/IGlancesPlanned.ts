import type { IAutoMovieMotionHumanGaze } from "@automovie/interface";

/** Glances in order, and the draws taken from the participant's stream. */
export interface IGlancesPlanned {
  layers: IAutoMovieMotionHumanGaze.ILayer[];
  drawn: number;
}
