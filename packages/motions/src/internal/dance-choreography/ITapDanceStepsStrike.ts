import type { IAutoMovieMotionHumanTapDance } from "@automovie/interface";

import type { TapDanceStrikePosition } from "./TapDanceStrikePosition";

/**
 * One strike of a step.
 */
export interface ITapDanceStepsStrike {
  /**
   * The leading foot or the other.
   */
  foot: StrikeFoot;

  /**
   * Quarter beats from the step's first beat.
   */
  at: number;

  /**
   * How the foot is set down.
   */
  mode: IAutoMovieMotionHumanTapDance.Part;

  /**
   * Where it lands.
   */
  where: TapDanceStrikePosition;

  /**
   * Whether it bears after landing.
   */
  bears: boolean;

  /**
   * The part that sounds; silent when absent.
   */
  sound?: IAutoMovieMotionHumanTapDance.Part;

  /**
   * Whether the foot rolls onto it without lifting (a rise or a heel's drop).
   */
  roll?: boolean;
}

/**
 * The alternatives of `StrikeFoot`'s site.
 */
type StrikeFoot = "lead" | "other";
