import type { IAutoMovieMotionHumanFoot } from "./IAutoMovieMotionHumanFoot";
import type { IAutoMovieMotionHumanHand } from "./IAutoMovieMotionHumanHand";

/**
 * Play notes on an instrument's keys, strings or fingerboard: a melody, a
 * chord or a whole score on a piano, a harp, a guitar or a cello.
 */
export interface IAutoMovieMotionHumanPlay extends IAutoMovieMotionHumanHand.IMeasureVoice {
  /**
   * End in action seconds, after the last note releases. When absent, the
   * action ends a brief phase after the release, leaving room to lift.
   */
  duration?: number;

  /**
   * A pedal already under the chosen foot. Its press times count from action
   * start. Note onsets still count from the `play` event after the approach.
   */
  pedal?: Omit<IAutoMovieMotionHumanFoot.IPedal, "phases">;
}
