import {
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionSoundEvent,
  type IAutoMovieApplyInteriorAcousticResponse,
  type IAutoMovieConstraintError,
  type IAutoMovieDeriveSoundPropagation,
  type IAutoMovieDialogueActivityRange,
  type IAutoMovieDialogueLipSync,
  type IAutoMovieDialogueSpeakerBinding,
  type IAutoMovieDialogueVisemeCompilation,
  type IAutoMovieFilmSound,
  type IAutoMovieJoinDialogueVisemes,
  type IAutoMovieLoudnessMeter,
  type IAutoMovieMasterProductionSound,
  type IAutoMovieMeasureLipSyncLag,
  type IAutoMovieMixFilmSound,
  type IAutoMovieProductionPhonemesToVisemes,
  type IAutoMovieProductionSoundPlan,
  type IAutoMovieProductionSoundRaster,
  type IAutoMovieProductionViseme,
  type IAutoMovieRenderProductionSound,
  type IAutoMovieRenderedProductionSound,
  type IAutoMovieResolvedRig,
  type IAutoMovieResult,
  type IAutoMovieSoundLayout,
  type IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import { joinDialogueVisemes as joinDialogueVisemesInternal } from "../internal/dialogue-visemes/joinDialogueVisemes";
import { phonemesToVisemes as phonemesToVisemesInternal } from "../internal/dialogue-visemes/phonemesToVisemes";
import { listFilmRecordings as listFilmRecordingsInternal } from "../internal/film-sound/listFilmRecordings";
import { measureDialogueLipSync as measureDialogueLipSyncInternal } from "../internal/film-sound/measureDialogueLipSync";
import { mixFilm as mixFilmInternal } from "../internal/film-sound/mixFilm";
import { applyInteriorAcousticResponse as applyInteriorAcousticResponseInternal } from "../internal/interior-acoustics/applyInteriorAcousticResponse";
import { lipSyncWindowFrames as lipSyncWindowFramesInternal } from "../internal/lip-sync/lipSyncWindowFrames";
import { measureLipSyncLag as measureLipSyncLagInternal } from "../internal/lip-sync/measureLipSyncLag";
import { soundOpening as soundOpeningInternal } from "../internal/lip-sync/soundOpening";
import { createLoudnessMeter as createLoudnessMeterInternal } from "../internal/loudness-metering/createLoudnessMeter";
import { masterProductionSound as masterProductionSoundInternal } from "../internal/sound-limiting/masterProductionSound";
import { dialogueActivity as dialogueActivityInternal } from "../internal/sound-mixing/dialogueActivity";
import { dialogueFrameLevels as dialogueFrameLevelsInternal } from "../internal/sound-mixing/dialogueFrameLevels";
import { speechEndFrame as speechEndFrameInternal } from "../internal/sound-mixing/speechEndFrame";
import { deriveSoundPropagation as deriveSoundPropagationInternal } from "../internal/sound-propagation/deriveSoundPropagation";
import { assertRasterInput as assertRasterInputInternal } from "../internal/sound-rasters/assertRasterInput";
import { soundSpectrogram as soundSpectrogramInternal } from "../internal/sound-rasters/soundSpectrogram";
import { soundWaveform as soundWaveformInternal } from "../internal/sound-rasters/soundWaveform";
import { renderProductionSound as renderProductionSoundInternal } from "../internal/sound-rendering/renderProductionSound";
import {
  AutoMovieFilmProductionSoundEvidenceRasters,
} from "./AutoMovieFilmProductionSoundEvidenceRasters";

/** Deterministic sound planning, synthesis, dialogue and analysis operations. */
export namespace AutoMovieFilmSound {
  /** Film clock consumed by sound frame calculations. */
  export interface IFrameClock {
    /** Film frames per second. */
    fps: number;
    /** Optional exact rational representation of the film rate. */
    frameRate?: IAutoMovieProductionFrameRate;
    /** Sample rate of the sound in hertz. */
    sampleRate: number;
  }

  /** Exclusive film-frame span used for per-frame sound levels. */
  export interface ILineFrames {
    /** Inclusive first frame. */
    startFrame: number;
    /** Exclusive frame after the span. */
    endFrame: number;
  }

  /** Applies a declared room-path response to interleaved PCM. */
  export function applyInteriorAcousticResponse(
    props: IAutoMovieApplyInteriorAcousticResponse.IProps,
  ): IAutoMovieResult<Float32Array<ArrayBufferLike>, IAutoMovieConstraintError> {
    return applyInteriorAcousticResponseInternal(props);
  }

  /** Checks raster input dimensions and whole frames of PCM before a sound image is emitted. */
  export function assertRasterInput(
    pcm: Float32Array,
    width: number,
    height: number,
    source: string,
    channels: number = 2,
  ): void {
    return assertRasterInputInternal(pcm, width, height, source, channels);
  }

  /**
   * Computes how strongly a line speaks in every frame, from zero to one, from its
   * linear RMS levels against the loudness of the line itself. It drives a
   * channel of any speaking body.
   *
   * @throws {Error} When the range closes the mouth above the level that opens it.
   */
  export function dialogueActivity(
    levels: ArrayLike<number>,
    range?: IAutoMovieDialogueActivityRange,
  ): number[] {
    return dialogueActivityInternal(levels, range);
  }

  /** Derives distance, arrival and spectral propagation for a sound cue. */
  export function deriveSoundPropagation(
    props: IAutoMovieDeriveSoundPropagation.IProps,
  ): NonNullable<IAutoMovieProductionSoundEvent["propagation"]> {
    return deriveSoundPropagationInternal(props);
  }

  /** Binds timed visemes to the uniquely resolved dialogue speaker. */
  export function joinDialogueVisemes(
    props: IAutoMovieJoinDialogueVisemes.IProps,
  ): IAutoMovieDialogueVisemeCompilation {
    return joinDialogueVisemesInternal(props);
  }

  /**
   * Masters a rendered mix to its integrated loudness and true-peak targets.
   * A mix below the loudness gate keeps its gain and carries a warning.
   * A measurable miss returns the closest master with an error.
   */
  export function masterProductionSound(
    props: IAutoMovieMasterProductionSound.IProps,
  ): IAutoMovieResult<
    IAutoMovieRenderedProductionSound,
    IAutoMovieConstraintError
  > {
    return masterProductionSoundInternal(props);
  }

  /** Number of frames `seconds` of lag need on each side of a measured span. */
  export function lipSyncWindowFrames(fps: number, seconds: number): number {
    return lipSyncWindowFramesInternal(fps, seconds);
  }

  /** Measures how far a sound's level lies from the channel that moves with it. */
  export function measureLipSyncLag(
    props: IAutoMovieMeasureLipSyncLag.IProps,
  ): IAutoMovieMeasureLipSyncLag.IResult {
    return measureLipSyncLagInternal(props);
  }

  /**
   * Tells how far a body stands in one of its sounds, from 0 at rest to 1 in the whole
   * sound, or null where the body has no such sound.
   *
   * @param rig The admitted rig of the body.
   * @param values The values of all its coordinates.
   * @param sound Id of the sound in `IAutoMovieRig.sounds`.
   */
  export function soundOpening(
    rig: Pick<IAutoMovieResolvedRig, "rig" | "coordinates" | "shares">,
    values: ArrayLike<number>,
    sound: string,
  ): number | null {
    return soundOpeningInternal(rig, values, sound);
  }

  /** Samples one dialogue line's linear RMS level on its film-frame clock. */
  export function dialogueFrameLevels(
    clock: IFrameClock,
    line: ILineFrames,
    samples: ArrayLike<number>,
  ): Float64Array {
    return dialogueFrameLevelsInternal(clock, line, samples);
  }

  /**
   * Maps IPA phoneme chunks to timed production visemes. A letter outside the alphabet and
   * a chunk without a span are passed over and named by a finding.
   */
  export function phonemesToVisemes(
    props: IAutoMovieProductionPhonemesToVisemes.IProps,
  ): IAutoMovieResult<IAutoMovieProductionViseme[], IAutoMovieConstraintError> {
    return phonemesToVisemesInternal(props);
  }

  /** Produces a spectrogram raster of the mean of all channels, two by default. */
  export function soundSpectrogram(
    pcm: Float32Array<ArrayBufferLike>,
    width: number = AutoMovieFilmProductionSoundEvidenceRasters.spectrogram
      .width,
    height: number = AutoMovieFilmProductionSoundEvidenceRasters.spectrogram
      .height,
    channels: number = 2,
  ): IAutoMovieProductionSoundRaster {
    return soundSpectrogramInternal(pcm, width, height, channels);
  }

  /** Produces a waveform raster of the loudest channel, of two by default. */
  export function soundWaveform(
    pcm: Float32Array<ArrayBufferLike>,
    width: number = AutoMovieFilmProductionSoundEvidenceRasters.waveform.width,
    height: number = AutoMovieFilmProductionSoundEvidenceRasters.waveform
      .height,
    channels: number = 2,
  ): IAutoMovieProductionSoundRaster {
    return soundWaveformInternal(pcm, width, height, channels);
  }

  /**
   * First frame whose nearest sample tick reaches the exclusive speech end.
   * Half ticks round forward. The sample count must be a positive safe integer
   * and the start tick and both frames must be addressable.
   */
  export function speechEndFrame(
    clock: IFrameClock,
    startFrame: number,
    samples: number,
  ): number {
    return speechEndFrameInternal(clock, startFrame, samples);
  }

  /**
   * Renders a production sound plan into fresh interleaved PCM.
   *
   * What cannot be mixed, such as a value outside its range or a line that is longer than
   * its span, is left out or replaced and named by a finding, and all the rest is heard.
   * An event that is no contact and states no `sound.source` is silent, which one warning
   * for each kind of event tells with its seconds.
   */
  export function renderProductionSound(
    props: IAutoMovieRenderProductionSound.IProps,
  ): IAutoMovieResult<
    IAutoMovieRenderedProductionSound,
    IAutoMovieConstraintError
  > {
    return renderProductionSoundInternal(props);
  }

  /**
   * Create a streaming ITU-R BS.1770-5 meter for interleaved PCM at a rate in
   * hertz, 48 kHz by default. The loudspeakers of a layout give each channel its
   * weight, and a number of channels weighs them alike.
   */
  export function createLoudnessMeter(
    channels: number | readonly IAutoMovieSoundLayout.ISpeaker[],
    sampleRate: number = 48_000,
  ): IAutoMovieLoudnessMeter {
    return createLoudnessMeterInternal(channels, sampleRate);
  }

  /**
   * Lists the recordings that a film's sound list and its events name, each once.
   *
   * Read and decode them at `sampleRate` for {@link mixFilm}. A line or cue that repeats an
   * id is not heard, so its files are not listed.
   *
   * @param props The sound list and its events, as `mixFilm` takes them.
   */
  export function listRecordings(
    props: Pick<IAutoMovieMixFilmSound.IProps, "sound" | "events" | "eventPreparation">,
  ): IRecordingList {
    return listFilmRecordingsInternal(props);
  }

  /** The recordings that a film's soundtrack needs. */
  export interface IRecordingList {
    /** Samples per second to which every recording is decoded. */
    readonly sampleRate: IAutoMovieProductionSoundPlan["sampleRate"];

    /** The lines that need a recording and its receipt, in list order. */
    readonly lines: readonly IRecordingList.ILine[];

    /** Each asset of a cue or event once: those of cues first, then those of events. */
    readonly assets: readonly IRecordingList.IAsset[];
  }

  /** The entries of a list of recordings. */
  export namespace IRecordingList {
    /** A line that needs its recording. */
    export interface ILine {
      /** The line with the names of its two files. */
      readonly line: IAutoMovieFilmSound.ILine;

      /** Place of the line in the input, for findings. */
      readonly path: string;
    }

    /** An asset that a cue or event plays. */
    export interface IAsset {
      /** Name of the asset. */
      readonly asset: string;

      /** Place in the input that names the asset first, for findings. */
      readonly path: string;
    }
  }

  /**
   * Plans, mixes and masters a film's soundtrack from decoded recordings.
   *
   * Each line is placed over its speech span. Speech past the film's end is cut there. A
   * line or cue that repeats an id, and all that has no recording, is left out. An error
   * beside the mix names each of these, after what the readers found of the same recording.
   * A named speaker without an actor is a warning.
   *
   * @param props The sound list, film clock, recordings, and optional loudness and events.
   * @returns The plan, the samples of the master, its measures and the adopted lines.
   */
  export function mixFilm(
    props: IMixFilmProps,
  ): IAutoMovieResult<
    IMixedFilm,
    IAutoMovieVideoEncodingError | IAutoMovieConstraintError
  > {
    return mixFilmInternal(props);
  }

  /** A film's sound list on its clock, with the recordings it names. */
  export interface IMixFilmProps extends Pick<
    IAutoMovieMixFilmSound.IProps,
    | "sound"
    | "frameRate"
    | "totalFrames"
    | "loudness"
    | "events"
    | "eventPreparation"
  > {
    /** What was read of each recording that {@link listRecordings} names. */
    readonly recordings: IRecordings;
  }

  /** Decoded recordings, each with the findings of its reader. */
  export interface IRecordings {
    /** The recording of each line by the id of the line; null when it cannot be read. */
    readonly lines: ReadonlyMap<
      string,
      IAutoMovieResult<
        IRecordings.ILine,
        IAutoMovieVideoEncodingError,
        IRecordings.ILine | null
      >
    >;

    /** The recording of each asset by its name; null when it cannot be read. */
    readonly assets: ReadonlyMap<
      string,
      IAutoMovieResult<
        IRecordings.IAsset,
        IAutoMovieVideoEncodingError,
        IRecordings.IAsset | null
      >
    >;
  }

  /** The recordings of lines and assets. */
  export namespace IRecordings {
    /** The recording of a line. */
    export interface ILine {
      /** The admitted receipt. */
      readonly receipt: IAutoMovieMixFilmSound.ILine["receipt"];

      /** Mono samples at the rate of the list. */
      readonly samples: Float32Array;
    }

    /** The recording of a cue or an event. */
    export interface IAsset {
      /** Digest of the file, which is part of the plan's fingerprint. */
      readonly digest: string;

      /** Mono samples at the rate of the list; null when the file has no readable sound. */
      readonly samples: Float32Array | null;
    }
  }

  /** The mastered soundtrack before it is stored in a file. */
  export interface IMixedFilm
    extends
      Pick<IAutoMovieMixFilmSound.IResult, "plan" | "analysis" | "loudness" | "lines">,
      Pick<IAutoMovieRenderedProductionSound, "pcm"> {}

  /**
   * Measures the lip-sync of adopted dialogue against the bodies as they were drawn.
   *
   * How far each speaking body stands in its open sound is compared with the speech levels in
   * a window widened by `ceil(0.25 * fps)` frames on each side. A frame without the body is
   * left out and counted. An unbound speaker, and an actor that no drawn frame shows with
   * that sound, are told as unmeasured.
   *
   * @param props The adopted lines, bindings, film clock and what was drawn.
   * @returns One entry per line and actor in list order, and one without an actor for a line
   *   nobody is bound to.
   */
  export function measureDialogueLipSync(
    props: IMeasureDialogueLipSyncProps,
  ): IAutoMovieDialogueLipSync[] {
    return measureDialogueLipSyncInternal(props);
  }

  /** What measuring the lip-sync of adopted dialogue reads. */
  export interface IMeasureDialogueLipSyncProps {
    /** The adopted lines with their receipts and samples at the clock's rate. */
    readonly lines: readonly IAutoMovieMixFilmSound.ILine[];

    /** The film's speaker-to-actor bindings. */
    readonly speakers: readonly IAutoMovieDialogueSpeakerBinding[];

    /** The film clock and its frame count. */
    readonly plan: Pick<
      IAutoMovieProductionSoundPlan,
      "fps" | "frameRate" | "sampleRate" | "totalFrames"
    >;

    /**
     * How far the actor of each binding stood in its open sound at each output frame, by
     * frame index, as `IAutoMovieDrawnPass.voices`.
     */
    readonly drawn: readonly (readonly (number | null)[] | undefined)[];
  }
}
