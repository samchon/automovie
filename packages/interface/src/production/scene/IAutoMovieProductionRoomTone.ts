import type { IAutoMovieSoundSource } from "../delivery/IAutoMovieSoundSource";

/**
 * One room-tone bed: a continuous, seeded noise floor under a dialogue scene
 * that has no recording to supply one.
 *
 * Film's `renderProductionSound` generates it on the ambience bus from the
 * counter-based noise stream of `seed`, shaped by one slope so that its
 * octave-band energy falls or rises by `tiltDbPerOctave`, and scaled so that its
 * RMS amplitude is `levelDbfs`. A bed
 * is one signal over its whole interval, so it continues across any cut inside
 * it. Two beds where one ends on the frame the other starts meet with an
 * equal-power crossfade centred on that boundary; any other bed edge fades in
 * or out inside its interval. A bed that leaves the film, an empty or reversed
 * interval, beds that overlap, a negative crossfade and a tilt that no slope can
 * hold are told in warnings that name the bed, and each bed sounds in its part of
 * the film.
 */
export interface IAutoMovieProductionRoomTone {
  /** Bed id, unique among the film's beds, by which a finding names it. */
  id: string;

  /**
   * Film-global inclusive start frame, a nonnegative safe integer.
   *
   * @type int64
   * @minimum 0
   * @maximum 9007199254740991
   */
  startFrame: number;

  /**
   * Film-global exclusive end frame, after `startFrame` and no later than the
   * film's last frame.
   */
  endFrame: number;

  /**
   * RMS amplitude of the bed in dB relative to full scale, `20 log10(rms)`,
   * such as −50 for an RMS amplitude of 0.0032.
   */
  levelDbfs: number;

  /**
   * Slope of the bed's octave-band energy in dB per octave: 0 is pink noise,
   * +3.01 is white noise and a negative value darkens the floor.
   */
  tiltDbPerOctave: number;

  /**
   * Length in seconds of the bed's fades: the crossfade with a bed it meets,
   * and the fade at a free edge. Where both meeting beds declare one, the
   * longer is used. Absent: the other bed's, and 0.1 when that has none either.
   *
   * @minimum 0
   */
  crossfadeSeconds?: number;

  /** Seed of the bed's noise stream; the same seed gives the same samples. */
  seed: number;

  /**
   * Optional body, site, or region source binding this room tone to a spatial
   * region or place (#8847).
   */
  readonly source?: IAutoMovieSoundSource;
}
