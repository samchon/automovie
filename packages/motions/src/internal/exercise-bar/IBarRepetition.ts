import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

/** One way out and back of a repeated bar exercise. */
export interface IBarRepetition {
  /** The event reached going out, suffixed with the one-based repetition. */
  out: string;

  /** The event reached coming back, suffixed likewise. */
  back: string;

  /** The posture going out reaches: a pull-up's top, a dip's bottom. */
  reached: IAutoMovieMotionHumanLieDown.IPose;

  /** The posture coming back returns to: the hang or the support. */
  rest: IAutoMovieMotionHumanLieDown.IPose;

  /** Seconds of the move out. */
  going: number;

  /** Seconds of the move back. */
  coming: number;
}
