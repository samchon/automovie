import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/**
 * An ankle-over-knee rest after sitting on a chair with both feet down.
 *
 * The registered crossAnkleOverKnee law owns admission against the entry seat,
 * floor contacts and the performer's leg reach.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanCrossAnkleOverKnee {
  /** The ankle to lift over the other knee. Defaults to right. */
  side?: AutoMovieHumanSide;

  /**
   * Seconds resting across the other knee before returning. Defaults to 1.
   * Minimum 0.
   */
  hold?: number;
}
