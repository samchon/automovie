import type { IAutoMoviePathFrame } from "../frame/IAutoMoviePathFrame";
import type { IAutoMovieMotion } from "../schedule/IAutoMovieMotion";

/**
 * A gait baked along an authored XZ path, with its per-keyframe baseline
 * frames. Whole-cycle snapping determines duration and effective speed; ground
 * Y and gait bob do not contribute to the reported horizontal length.
 *
 * @todo Waits for the engine to play a periodic schedule of contacts for any
 *   number of ends. Then that schedule replaces this gait.
 */
export interface IAutoMoviePathLocomotion {
  /** The baked non-looping clip. */
  motion: IAutoMovieMotion;

  /** One path frame per output keyframe, in time order. */
  frames: IAutoMoviePathFrame[];

  /** Total horizontal (XZ) arc length of the path, meters. */
  length: number;

  /** Effective speed after cycle snapping, m/s (`length / duration`). */
  speed: number;

  /** Whole gait cycles baked. */
  cycles: number;
}
