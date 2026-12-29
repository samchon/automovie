import type { IAutoMovieConstraintError } from "../../errors/IAutoMovieConstraintError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMovieProductionReader } from "../../film/IAutoMovieProductionReader";
import type { IAutoMovieFilmSound } from "../../production/delivery/IAutoMovieFilmSound";
import type { IAutoMovieLoudnessIntent } from "../../production/delivery/IAutoMovieLoudnessIntent";
import type { IAutoMovieProductionSoundAnalysis } from "../../production/delivery/IAutoMovieProductionSoundAnalysis";
import type { IAutoMovieProductionSoundPlan } from "../../production/delivery/IAutoMovieProductionSoundPlan";
import type { IAutoMovieRenderedProductionSound } from "../../production/delivery/IAutoMovieRenderedProductionSound";
import type { IAutoMovieSoundPlace } from "../../production/delivery/IAutoMovieSoundPlace";
import type { IAutoMovieProductionTtsReceipt } from "../../production/scene/IAutoMovieProductionTtsReceipt";
import type { IAutoMovieProductionFrameRate } from "../../production/timeline/IAutoMovieProductionFrameRate";

/**
 * Inputs and result of mixing a film's sound list into its delivered
 * soundtrack.
 */
export namespace IAutoMovieMixFilmSound {
  /**
   * A film's sound list, its clock, and the host that reads the files the list
   * names.
   *
   * Render's `mixFilmSound` reads the WAVE file and receipt of every line and the
   * asset of every cue through `read`, decodes them at 48 kHz and stores the
   * finished WAVE file. In between, `AutoMovieFilmSound.mixFilm` plans the sound
   * on this clock with the given events, places the lines, levels each to the
   * dialogue target of `loudness`, mixes them, and masters the mix to the
   * integrated target under the true-peak ceiling. What cannot be heard is left
   * out, and an error beside the mix tells it.
   */
  export interface IProps {
    /** The film's sound list. */
    sound: IAutoMovieFilmSound;

    /** The film's exact frame rate. */
    frameRate: IAutoMovieProductionFrameRate;

    /** The film's whole frame count. */
    totalFrames: number;

    /** Read one production-relative file whole; reject when it cannot be read. */
    read: (path: string) => Promise<Uint8Array>;

    /** The production's loudness targets; absent, the mix uses EBU R 128. */
    loudness?: IAutoMovieLoudnessIntent | undefined;

    /**
     * Sound events already lowered onto this clock, such as a capture
     * subject's `soundEvents`; absent, the plan has no event.
     */
    events?: IAutoMovieMixFilmSound.IEvents | undefined;

    /** Prepared event sound with the findings of any omitted occurrences. */
    eventPreparation?: IAutoMovieMixFilmSound.IEventPreparation | undefined;

    /**
     * Optional compiled production reader supplying live staged body poses,
     * shot cameras across cuts, and environment sites for resolving sound
     * sources when an item omits an explicit `place` (`#8847`).
     */
    production?: IAutoMovieProductionReader | undefined;

    /**
     * Optional JSON-serializable pre-resolved trajectories, room spans, and
     * findings for sound items that declare a `source` without an explicit
     * `place`, for mixing across a process boundary without a live
     * `production` reader (`#8847`, `#9001`).
     */
    sourcePreparation?: IAutoMovieMixFilmSound.ISourcePreparation | undefined;

    /** How the WAVE file stores the samples. Default `pcm16`. */
    samples?: IAutoMovieMixFilmSound.SampleFormat;
  }

  /**
   * How the mixed samples are stored: whole numbers of 16 bits, or 32-bit
   * floating point, which leaves the rounding to the encoder of the delivery.
   */
  export type SampleFormat = "pcm16" | "float32";

  /**
   * Sound events on a film's frame grid, ordered by frame then id, and the
   * propagation profile their `propagation` was derived with, absent when no
   * event carries one.
   */
  export type IEvents = Pick<
    IAutoMovieProductionSoundPlan,
    "events" | "propagationProfile"
  >;

  /** The sound that could be placed and its original authored findings. */
  export type IEventPreparation = IAutoMovieResult<IEvents, IAutoMovieConstraintError, IEvents | null>;

  /**
   * One contiguous film-frame span during which a resolved sound source stays
   * in one declared room, or outside every declared room when `room` is
   * omitted.
   */
  export interface ISourceRoomSpan {
    /**
     * Film-global inclusive start frame.
     *
     * @type int64
     * @minimum 0
     */
    readonly startFrame: number;

    /**
     * Film-global exclusive end frame, after `startFrame`.
     *
     * @type int64
     * @minimum 1
     */
    readonly endFrame: number;

    /**
     * Declared room id active over `[startFrame, endFrame)`, or omitted when
     * outside every declared room.
     */
    readonly room?: string | undefined;
  }

  /**
   * JSON-serializable spatial trajectory, room assignment, contiguous room
   * spans, and preparation warnings resolved for one authored sound item.
   */
  export interface IResolvedSource {
    /**
     * Resolved listener-relative trajectory keys and nominal reference
     * distance; omitted when the source could not be resolved.
     */
    readonly place?: IAutoMovieSoundPlace | undefined;

    /**
     * Assigned or explicit room id; omitted when no declared room applies.
     */
    readonly room?: string | undefined;

    /**
     * Contiguous film-frame spans tracking room membership while the source
     * sounds.
     */
    readonly roomSpans?: readonly IAutoMovieMixFilmSound.ISourceRoomSpan[] | undefined;

    /**
     * Non-blocking constraint findings collected while resolving the source.
     */
    readonly warnings?: readonly IAutoMovieConstraintError[] | undefined;
  }

  /**
   * JSON-serializable prepared trajectories and room spans for items in a
   * film's sound list that resolve from a scene `source` without an explicit
   * `place`.
   */
  export interface ISourcePreparation {
    /** Prepared source resolutions keyed by cue id (`sound.cues[i].id`). */
    readonly cues?: Readonly<Record<string, IAutoMovieMixFilmSound.IResolvedSource>> | undefined;

    /** Prepared source resolutions keyed by dialogue line id (`sound.lines[i].id`). */
    readonly lines?: Readonly<Record<string, IAutoMovieMixFilmSound.IResolvedSource>> | undefined;

    /** Prepared source resolutions keyed by room-tone bed id (`sound.roomTone[i].id`). */
    readonly roomTone?: Readonly<Record<string, IAutoMovieMixFilmSound.IResolvedSource>> | undefined;
  }

  /** The mixed soundtrack, the plan it was mixed from, and the adopted lines. */
  export interface IResult {
    /**
     * 48 kHz WAVE file of the master in the asked sample format, with one channel for each
     * loudspeaker of the sound list's layout, or two without one.
     */
    wav: Uint8Array;

    /**
     * `sha256:` digest of `wav`.
     *
     * @pattern ^sha256:[0-9a-f]{64}$
     */
    sha256: string;

    /** The sound plan built from the list on the film clock. */
    plan: IAutoMovieProductionSoundPlan;

    /** Measurements of the master before it is stored. */
    analysis: IAutoMovieProductionSoundAnalysis;

    /** The targets the mix applied, each line's gain and the master stage. */
    loudness: IAutoMovieRenderedProductionSound.ILoudness;

    /**
     * Each adopted line in list order, with its admitted receipt and its
     * samples at 48 kHz.
     */
    lines: IAutoMovieMixFilmSound.ILine[];
  }

  /**
   * One adopted line on the film clock, which the mix and the lip-sync measure
   * share.
   */
  export interface ILine {
    /** The line in the sound plan, over its speech span. */
    line: IAutoMovieProductionSoundPlan["dialogue"][number];

    /** The admitted receipt. */
    receipt: IAutoMovieProductionTtsReceipt;

    /** Mono samples at 48 kHz, as the mix received them. */
    samples: Float32Array;
  }
}
