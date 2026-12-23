import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/**
 * One strike and rebound with a held drumstick at a fixed, horizontal cymbal's
 * `edge`. The stick stays in the same hand. The chain can align `contact1` to a
 * cue.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanCymbalStrike {
  /** The drumstick's prop subject, declaring `grip` and `face`. */
  stick: string;

  /** The fixed cymbal's prop subject, declaring its upward-facing `edge`. */
  cymbal: string;

  /** The hand that already grips the stick. */
  hand: AutoMovieHumanSide;
}
