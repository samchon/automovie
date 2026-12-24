/**
 * One string of a fretted instrument.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanHandVoiceString {
  /** The string's site on the instrument. */
  site: string;

  /** Its open pitch, a MIDI note number. */
  pitch: number;
}
