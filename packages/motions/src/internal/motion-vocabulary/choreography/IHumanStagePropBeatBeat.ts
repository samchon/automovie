import type { IAutoMovieMotionHumanStrikingAdvance } from "@automovie/interface";

import type { IHumanStagePropBeatPose } from "./IHumanStagePropBeatPose";

/**
 * One beat's blocking.
 */
export interface IHumanStagePropBeatBeat {
  /**
   * Fallback mark on the model.
   */
  mark: string;
  /**
   * Authored duration, seconds.
   */
  duration: number;
  /**
   * Axial trunk travel, degrees in the beat's authoring frame.
   */
  turn: number;
  /**
   * Whether the shared stance planner moves a foot.
   */
  advance: IAutoMovieMotionHumanStrikingAdvance.Advance;
  /**
   * Read the scene silhouette through a normalized pose span.
   */
  sample(ratio: number): IHumanStagePropBeatPose;
}
