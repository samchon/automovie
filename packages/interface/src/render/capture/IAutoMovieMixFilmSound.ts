import type { IAutoMovieConstraintError } from "../../errors/IAutoMovieConstraintError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMovieFilmSound } from "../../production/delivery/IAutoMovieFilmSound";
import type { IAutoMovieLoudnessIntent } from "../../production/delivery/IAutoMovieLoudnessIntent";
import type { IAutoMovieProductionSoundAnalysis } from "../../production/delivery/IAutoMovieProductionSoundAnalysis";
import type { IAutoMovieProductionSoundPlan } from "../../production/delivery/IAutoMovieProductionSoundPlan";
import type { IAutoMovieRenderedProductionSound } from "../../production/delivery/IAutoMovieRenderedProductionSound";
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
   * Render's `mixFilmSound` reads every line's WAVE file and receipt
   * and every cue's asset through `read`, admits each receipt against its
   * bytes, decodes every file at 48 kHz, builds the sound plan on this clock
   * with the given events and mixes it with
   * `AutoMovieFilmSound.renderProductionSound`, levelling each line to the
   * dialogue target of `loudness`; `AutoMovieFilmSound.masterProductionSound`
   * then brings the mix to the integrated target under the true-peak ceiling. It
   * refuses a line too quiet to level, a master that misses the tolerance, duplicate line or cue ids, a file `read` cannot supply, naming
   * its path, and every refusal of admission, decoding, planning and mixing.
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
   * One adopted line as render's `admitFilmDialogue` admits and places
   * it, which the mix, the dialogue mouths and the lip-sync measure share.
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
