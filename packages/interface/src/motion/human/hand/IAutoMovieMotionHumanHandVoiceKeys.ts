/**
 * An instrument whose notes are pressed: piano, organ or accordion keys.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanHandVoiceKeys {
  /** The variant's tag. */
  type: "keys";

  /** Site prefix followed by the key number relative to `zero`. */
  prefix: string;

  /** The instrument's subject. */
  prop: string;

  /**
   * The MIDI number of the site `key0`, such as 20 for a piano whose lowest key,
   * A0, is `key1`; 0 when absent.
   */
  zero?: number;

  /**
   * How far a key goes down, metres, positive.
   *
   * @exclusiveMinimum 0
   */
  travel: number;
}
