import type { IAutoMovieMotionHumanStuntFall } from "./IAutoMovieMotionHumanStuntFall";

/**
 * Fall from a ledge onto a pad or the ground.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanStuntFallHigh {
  /** Discriminant: a high fall. */
  kind: "high";

  /** How the body leaves the ledge; `step` when absent. */
  exit?: IAutoMovieMotionHumanStuntFall.Exit;

  /** Subject of the pad or airbag landed on; the ground when absent. */
  pad?: string;

  /** Id of the pad's top surface affordance; `surface` when absent. */
  top?: string;

  /** A descender's final speed, metres per second; a free fall when absent. */
  descender?: number;
}
