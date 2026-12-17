/** An instrument whose notes are pressed: piano, organ or accordion keys. */
export interface IAutoMovieMotionHumanHandVoiceKeys {
  /** The variant's tag. */
  type: "keys";

  /** The instrument's subject; each key is the site `key<MIDI number>`. */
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
