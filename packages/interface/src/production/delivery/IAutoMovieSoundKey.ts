/** A value that a curve of a sound graph has at one moment. */
export interface IAutoMovieSoundKey {
  /**
   * Seconds since the start of the sound.
   *
   * @minimum 0
   */
  readonly at: number;

  /** The value in the unit of the field that holds the curve. */
  readonly value: number;
}
