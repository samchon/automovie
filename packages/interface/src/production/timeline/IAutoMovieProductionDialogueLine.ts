import type { IAutoMovieSoundPlace } from "../delivery/IAutoMovieSoundPlace";
import type { IAutoMovieSoundSource } from "../delivery/IAutoMovieSoundSource";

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
   * Where the sound lies in the picture. Omitted: derived from `source` when
   * supplied, or every full-range loudspeaker plays it alike. Never combined
   * with `source` as an additive offset: explicit `place` keys override.
   */
  place?: IAutoMovieSoundPlace;

  /**
   * Optional body, site, or region source from which Film derives this line's
   * place, distance, and room when `place` is omitted (#8847).
   */
  readonly source?: IAutoMovieSoundSource;

  /**
   * Id of the room in `rooms` whose reverberation the sound takes. Its level
   * follows from the distance at which the sound has its own level,
   * `place.referenceMeters`, and 1 m without one.
   *
   * Omitted: none, since a recording may already carry the room it was made in.
   */
  room?: string;
}
