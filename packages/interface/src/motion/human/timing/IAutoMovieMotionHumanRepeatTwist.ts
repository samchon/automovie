import type { IAutoMovieMotionHumanEffector } from "../templates/interaction/IAutoMovieMotionHumanEffector";

/** A twist about a held axis and back (a screwdriver). */
export interface IAutoMovieMotionHumanRepeatTwist {
  /** The variant's tag: `twist`. */
  type: "twist";
  /** The held prop's site whose axis turns. */
  effector: IAutoMovieMotionHumanEffector;
  /** The twist each cycle, degrees, within the forearm's rotation. */
  angle: number;
}
