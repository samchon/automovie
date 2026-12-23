import type { IAutoMovieMotionHumanLogRoll } from "../interaction/IAutoMovieMotionHumanLogRoll";

/**
 * A roll of a given number of half turns.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanLogRollByHalfTurns
  extends IAutoMovieMotionHumanLogRoll.IBase {
  /** Discriminant of the roll by half turns. */
  type: "halfTurns";

  /** How many half turns are rolled. */
  halfTurns: number;

  /** Never present: a counted roll names no floor point. */
  to?: never;
}
