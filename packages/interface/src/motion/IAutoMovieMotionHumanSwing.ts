import type { IAutoMovieMotionHumanSword } from "./IAutoMovieMotionHumanSword";
import type { IAutoMovieMotionHumanSwordGuard } from "./IAutoMovieMotionHumanSwordGuard";

/** The parameter presets of the bunt, spike and putt blade-work rows. */
export namespace IAutoMovieMotionHumanSwing {
  /** How many hands hold the implement: one or two. */
  export type Hands = 1 | 2;

  /**
   * A swing preset that fixes the line the cut comes from: the volleyball
   * spike row, kept only for the scenes that still call it (its successor is
   * the precision row `volleyballSpike`). Spread into the cut's parameters;
   * the composition gives the rest.
   */
  export interface IStrokePreset {
    /** The line the cut comes from. */
    from: IAutoMovieMotionHumanSword.Line;
  }

  /**
   * A swing preset that fixes the line and the grip: the putt row, kept only
   * for the scenes that still call it (its successor is the precision row
   * `golfPutt`).
   */
  export interface IGripPreset extends IStrokePreset {
    /** How many hands hold the implement. */
    hands: Hands;
  }

  /**
   * A swing preset that fixes the guard and the grip: the bunt row, the bat
   * held level before the body, kept only for the scenes that still call it
   * (its successor is the precision row `baseballBunt`).
   */
  export interface IBuntPreset {
    /** The guard held. */
    guard: IAutoMovieMotionHumanSwordGuard.Guard;

    /** How many hands hold the bat. */
    hands: Hands;
  }
}
