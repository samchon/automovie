/** The accent of a spoken word. */
export interface IAutoMovieMotionSpeechStress {
  /** The frame its syllable peaks, inside the word on the line's clock. */
  readonly frame: number;

  /**
   * How strong it is: 1 is the strongest accent of the voice.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  readonly strength: number;
}
