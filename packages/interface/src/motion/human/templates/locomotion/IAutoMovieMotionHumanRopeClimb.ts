import type { IAutoMovieMotionManner } from "../../../profile/IAutoMovieMotionManner";

/**
 * Climb an upright rope hand over hand.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanRopeClimb {
  /** Discriminant: a rope climb. */
  kind: "climb";

  /** Subject of the fixed rope prop. */
  rope: string;

  /** Id of its upright `bar` affordance. */
  line: string;

  /** How far the hands rise, metres. */
  rise: number;

  /** The performer's manner, which varies each move's beat. */
  manner?: IAutoMovieMotionManner;
}
