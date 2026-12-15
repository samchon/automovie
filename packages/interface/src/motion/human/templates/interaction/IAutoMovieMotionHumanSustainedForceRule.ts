import type { IAutoMovieMotionHumanSustainedForceRead } from "./IAutoMovieMotionHumanSustainedForceRead";

/** A force given by a rule of film time. */
export interface IAutoMovieMotionHumanSustainedForceRule {
  /** Discriminant of the force rule. */
  type: "rule";

  /** Reads the world force at a film second. */
  read: IAutoMovieMotionHumanSustainedForceRead;

  /** Never present: a rule states no constant value. */
  value?: never;
}
