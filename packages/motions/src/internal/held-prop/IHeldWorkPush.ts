import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionPropDrive,
} from "@automovie/interface";

/**
 * The free hand's part of the work.
 */
export interface IHeldWorkPush {
  /**
   * The free wrist's travel to the contact at the start, metres.
   */
  travel: number;

  /**
   * The free arm under the work's clock.
   */
  arm: (
    clock: IAutoMovieMotionClock,
    drives: readonly IAutoMovieMotionPropDrive[],
  ) => IAutoMovieMotionHumanPrimitive;

  /**
   * The free hand's bearing grip under the work's clock.
   */
  contact: (
    clock: IAutoMovieMotionClock,
  ) => IAutoMovieMotionHumanContactWindow;

  /**
   * The free hand.
   */
  side: AutoMovieHumanSide;

  /**
   * The holding arm bringing the prop before the body under the work's clock;
   * none when the prop stays where it is.
   */
  holder: (clock: IAutoMovieMotionClock) => IAutoMovieMotionHumanPrimitive[];
}
