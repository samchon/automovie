import type { IAutoMovieSoundPlace } from "../delivery/IAutoMovieSoundPlace";

/**
 * One dialogue line on the sound plan's film clock.
 *
 * A line with adopted speech spans its speech span: the half-open frame
 * interval from its start frame to the first frame whose boundary sample tick
 * is at least the start tick plus the line's sample count at the plan rate.
 * Ducking and visemes read this span unchanged. A caption line without adopted
 * speech keeps its caption window.
 */
export interface IAutoMovieProductionDialogueLine {
  /** Exact line id, unique within the film. */
  id: string;

  /** Spoken and captioned text. */
  text: string;

  /** Authored language tag. */
  language: string;

  /** Optional authored speaker identity. */
  speaker?: string;

  /**
   * The level of the voice in decibels above conversation, as
   * `IAutoMovieMotionSpeechLine.volume`. Omitted: 0.
   */
  volume?: number;

  /** Film-global inclusive start frame. */
  startFrame: number;

  /**
   * Film-global exclusive end frame: the speech end frame for a spoken line,
   * the caption end otherwise.
   */
  endFrame: number;

  /**
   * Seconds in which the line rises from silence at its start, against a click.
   *
   * @minimum 0
   * @default 0.005
   */
  fadeInSeconds?: number;

  /**
   * Seconds in which the line falls to silence at its end.
   *
   * @minimum 0
   * @default 0.005
   */
  fadeOutSeconds?: number;

  /**
   * Where the sound lies in the picture. Omitted: every full-range loudspeaker
   * plays it alike, as for a voice or music without a place.
   */
  place?: IAutoMovieSoundPlace;

  /**
   * Id of the room in `rooms` whose reverberation the sound takes. Its level
   * follows from the distance at which the sound has its own level,
   * `place.referenceMeters`, and 1 m without one.
   *
   * Omitted: none, since a recording may already carry the room it was made in.
   */
  room?: string;
}
