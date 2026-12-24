import type { IAutoMovieMotionHumanPulses } from "./IAutoMovieMotionHumanPulses";

/**
 * Shown affect, such as a laugh or a sigh, over whatever a person does.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanLayerAffect {
  /** The variant's tag. */
  type: "affect";

  /** The displays, in any order. Overlapping ones add. */
  displays: readonly IAutoMovieMotionHumanPulses[];
}
