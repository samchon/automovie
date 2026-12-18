import type { IAutoMovieMotionHumanDefenceOutcome } from "@automovie/interface";

/** What the timing of an answer to another movement is decided from, in film seconds. */
export interface IHumanAnswerTiming {
  /** The second the other movement starts. */
  launch: number;

  /** The second the answer must be in place by; after the launch. */
  hit: number;

  /** How much of the other movement its preparation shows, in [0, 1]. */
  telegraph: number;

  /** How long the answering movement takes, seconds; positive. */
  movement: number;

  /** The second the performer is free to move. */
  earliest: number;

  /** The reaction time the performer draws, seconds. */
  reaction: number;

  /** The fastest and the slowest plausible reaction time, seconds. */
  reactions: readonly [number, number];

  /** The least and the greatest lead the preparation gives, seconds. */
  leads: readonly [number, number];

  /** The outcome the author asks for; the performer's own when absent. */
  outcome?: IAutoMovieMotionHumanDefenceOutcome.Outcome;
}
