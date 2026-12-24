import type { IAutoMovieMotionHumanSustainedForceRead } from "./IAutoMovieMotionHumanSustainedForceRead";

/**
 * A force given by a rule of film time.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanSustainedForceRule {
  /** Discriminant of the force rule. */
  type: "rule";

  /** Reads the world force at a film second. */
  read: IAutoMovieMotionHumanSustainedForceRead;

  /** Never present: a rule states no constant value. */
  value?: never;
}
