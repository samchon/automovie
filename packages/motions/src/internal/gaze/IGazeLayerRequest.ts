import type { IAutoMovieMotionHumanGaze } from "@automovie/interface";

import { prepareGazeLayerTransition } from "./prepareGazeLayerTransition";
import { prepareSplitHumanGaze } from "./prepareSplitHumanGaze";

/**
 * One authored gaze and what no moment of it changes.
 */
export interface IGazeLayerRequest {
  /**
   * The authored gaze.
   */
  request: IAutoMovieMotionHumanGaze.ILayer;

  /**
   * Where it starts, seconds.
   */
  start: number;

  /**
   * Where it returns, seconds; never when absent.
   */
  end: number | undefined;

  /**
   * The parts it recruits.
   */
  recruit: IAutoMovieMotionHumanGaze.Recruit;

  /**
   * The split of a direction between those parts.
   */
  split: ReturnType<typeof prepareSplitHumanGaze>;

  /**
   * How far a part that turns in a duration has turned.
   */
  turned: ReturnType<typeof prepareGazeLayerTransition>;
}
