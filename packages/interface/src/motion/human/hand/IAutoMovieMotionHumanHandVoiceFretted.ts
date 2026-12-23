import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanHandVoiceString } from "./IAutoMovieMotionHumanHandVoiceString";

/**
 * An instrument stopped on a fingerboard: a guitar, a violin or a cello.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanHandVoiceFretted {
  /** The variant's tag. */
  type: "fretted";

  /** The instrument's subject. */
  prop: string;

  /**
   * The strings in order across the fingerboard, each a site whose +X runs
   * from the nut to the bridge over its open length.
   */
  strings: readonly IAutoMovieMotionHumanHandVoiceString[];

  /**
   * How many semitones the fingerboard stops, a whole number, positive.
   *
   * @exclusiveMinimum 0
   * @multipleOf 1
   */
  frets: number;

  /** Site prefix followed by the fret's positive semitone number. */
  fretPrefix: string;

  /** The hand that stops the strings; `left` when absent. */
  stop?: AutoMovieHumanSide;

  /** How the other hand sounds them; a bow is traced apart (`none`). */
  sound: "pluck" | "strum" | "none";
}
