import type {
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanLook,
} from "@automovie/interface";

/**
 * A gaze shift as the owner plans it: its measure and its split.
 */
export interface IHumanGazeShift {
  measured: IAutoMovieMotionHumanLook.IMeasured;
  split: IAutoMovieMotionHumanGaze.ISplit;
}
