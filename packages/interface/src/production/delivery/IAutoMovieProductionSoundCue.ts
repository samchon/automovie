import type { IAutoMovieSoundPlace } from "./IAutoMovieSoundPlace";
import type { IAutoMovieSoundSource } from "./IAutoMovieSoundSource";

/** One cue of the film, placed on its clock for the mix. */
export interface IAutoMovieProductionSoundCue {
  /** Exact authored cue id. */
  id: string;

  /**
   * Asset whose decoded mono samples the caller supplies at the mix clock.
   * Without them the mixer reports the asset as missing and plays a generated
   * stand-in of the cue's bus.
   */
  asset: string;

  /** Film-global inclusive start frame. */
  startFrame: number;

  /** Exact cue duration in film frames. */
  durationFrames: number;

  /** Source-asset frame at which this edit begins. */
  sourceOffsetFrame: number;

  /**
   * Complete source-asset duration on the production frame clock.
   *
   * This is the declared ceiling the trim fits inside, never a selected span or
   * a playback-rate control: the cue reads `durationFrames` frames from
   * `sourceOffsetFrame` at unit rate, and `sourceOffsetFrame + durationFrames`
   * may not exceed this value. The planner copies this declaration without
   * decoding assets; callers own agreement with the asset's actual duration.
   */
  sourceDurationFrames: number;

  /** Authored linear gain. */
  gain: number;

  /** Exact fade-in duration in film frames. */
  fadeInFrames: number;

  /** Exact fade-out duration in film frames. */
  fadeOutFrames: number;

  /** Compiler-owned mix bus. */
  bus: "dialogue" | "music" | "effects" | "ambience";

  /**
   * Where the sound lies in the picture. Omitted: derived from `source` when
   * supplied, or every full-range loudspeaker plays it alike. Explicit `place`
   * keys override `source`.
   */
  place?: IAutoMovieSoundPlace;

  /**
   * Optional body, site, or region source from which Film derives this cue's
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

  /** Stable unsigned 32-bit procedural seed. */
  seed: number;
}
