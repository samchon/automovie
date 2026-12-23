import type { IAutoMovieMotionHumanFormation } from "./IAutoMovieMotionHumanFormation";

/**
 * Speed marks saved without their tag.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFormationLegacySpeedMarks {
  /** Absent from untagged speed marks. */
  type?: never;

  /** The speed marks, in film order. */
  marks: readonly IAutoMovieMotionHumanFormation.IMark[];

  /** Absent from untagged speed marks. */
  speed?: never;
}
