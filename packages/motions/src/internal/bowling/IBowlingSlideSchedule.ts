import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

/** The lead and trailing foot, recovery plant, events and planted intervals. */
export interface IBowlingSlideSchedule {
  /**
   * The sliding foot, opposite the delivery hand.
   */
  lead: AutoMovieHumanSide;

  /**
   * The trailing foot.
   */
  trail: AutoMovieHumanSide;

  /**
   * The recovery plant, action seconds.
   */
  settle: number;

  /**
   * The slide's cues.
   */
  events: IAutoMovieMotionEvent[];

  /**
   * Both feet's windows.
   */
  contacts: IAutoMovieMotionHumanContactWindow[];
}
