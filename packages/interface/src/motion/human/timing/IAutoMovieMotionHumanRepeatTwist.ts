import type { IAutoMovieMotionHumanEffector } from "../templates/interaction/IAutoMovieMotionHumanEffector";

/**
 * A twist about a held axis and back (a screwdriver).
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanRepeatTwist {
  /** The variant's tag: `twist`. */
  type: "twist";
  /** The held prop's site whose axis turns. */
  effector: IAutoMovieMotionHumanEffector;
  /** The twist each cycle, degrees, within the forearm's rotation. */
  angle: number;
}
