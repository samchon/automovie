import type { IAutoMovieMotionHumanEffector } from "./IAutoMovieMotionHumanEffector";

/** A twist about a held axis and back (a screwdriver). */
export interface IAutoMovieMotionHumanRepeatTwist {
  type: "twist";
  /** The held prop's site whose axis turns. */
  effector: IAutoMovieMotionHumanEffector;
  /** The twist each cycle, degrees, within the forearm's rotation. */
  angle: number;
}
