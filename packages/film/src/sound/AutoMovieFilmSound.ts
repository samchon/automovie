import {
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionSoundEvent,
  type IAutoMovieApplyInteriorAcousticResponse,
  type IAutoMovieConstraintError,
  type IAutoMovieDeriveSoundPropagation,
  type IAutoMovieDialogueActivityRange,
  type IAutoMovieDialogueLipSync,
  type IAutoMovieDialogueVisemeCompilation,
  type IAutoMovieJoinDialogueVisemes,
  type IAutoMovieLoudnessMeter,
  type IAutoMovieMasterProductionSound,
  type IAutoMovieMeasureLipSyncLag,
  type IAutoMovieMixFilmSound,
  type IAutoMovieProductionPhonemesToVisemes,
  type IAutoMovieProductionSoundRaster,
  type IAutoMovieProductionViseme,
  type IAutoMovieRenderProductionSound,
  type IAutoMovieRenderedProductionSound,
  type IAutoMovieResolvedRig,
  type IAutoMovieResult,
  type IAutoMovieSoundLayout,
  type IAutoMovieVideoEncodingError,
  type IAutoMovieWorkObserver,
} from "@automovie/interface";

import * as joinDialogueVisemesModule from "../internal/dialogue-visemes/joinDialogueVisemes";
import * as phonemesToVisemesModule from "../internal/dialogue-visemes/phonemesToVisemes";
import type { IFilmRecordingList } from "../internal/film-sound/IFilmRecordingList";
import type { IFilmRecordings } from "../internal/film-sound/IFilmRecordings";
import type * as iMeasureDialogueLipSyncProps from "../internal/film-sound/IMeasureDialogueLipSyncProps";
import type * as iMixFilmProps from "../internal/film-sound/IMixFilmProps";
import type * as iMixedFilm from "../internal/film-sound/IMixedFilm";
import * as filmSoundFindingModule from "../internal/film-sound/filmSoundFinding";
import { listFilmRecordings } from "../internal/film-sound/listFilmRecordings";
import * as measureDialogueLipSyncModule from "../internal/film-sound/measureDialogueLipSync";
import * as mixFilmModule from "../internal/film-sound/mixFilm";
import * as applyInteriorAcousticResponseModule from "../internal/interior-acoustics/applyInteriorAcousticResponse";
import * as lipSyncWindowFramesModule from "../internal/lip-sync/lipSyncWindowFrames";
import * as measureLipSyncLagModule from "../internal/lip-sync/measureLipSyncLag";
import * as soundOpeningModule from "../internal/lip-sync/soundOpening";
import * as createLoudnessMeterModule from "../internal/loudness-metering/createLoudnessMeter";
import * as masterProductionSoundModule from "../internal/sound-limiting/masterProductionSound";
import * as dialogueActivityModule from "../internal/sound-mixing/dialogueActivity";
import * as dialogueFrameLevelsModule from "../internal/sound-mixing/dialogueFrameLevels";
import * as speechEndFrameModule from "../internal/sound-mixing/speechEndFrame";
import { prepareFilmSoundSources } from "../internal/sound-planning/prepareFilmSoundSources";
import * as resolveScoreGraceTimingModule from "../internal/sound-planning/resolveScoreGraceTiming";
import * as deriveSoundPropagationModule from "../internal/sound-propagation/deriveSoundPropagation";
import * as assertRasterInputModule from "../internal/sound-rasters/assertRasterInput";
import * as soundSpectrogramModule from "../internal/sound-rasters/soundSpectrogram";
import * as soundWaveformModule from "../internal/sound-rasters/soundWaveform";
import * as renderProductionSoundModule from "../internal/sound-rendering/renderProductionSound";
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
    return applyInteriorAcousticResponseModule.applyInteriorAcousticResponse(props);
  }

  /** Checks raster input dimensions and whole frames of PCM before a sound image is emitted. */
  export function assertRasterInput(
    pcm: Float32Array,
    width: number,
    height: number,
    source: string,
    channels: number = 2,
  ): void {
    return assertRasterInputModule.assertRasterInput(pcm, width, height, source, channels);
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
    return dialogueActivityModule.dialogueActivity(levels, range);
  }

  /** Derives distance, arrival and spectral propagation for a sound cue. */
  export function deriveSoundPropagation(
    props: IAutoMovieDeriveSoundPropagation.IProps,
  ): NonNullable<IAutoMovieProductionSoundEvent["propagation"]> {
    return deriveSoundPropagationModule.deriveSoundPropagation(props);
  }

  /** Binds timed visemes to the uniquely resolved dialogue speaker. */
  export function joinDialogueVisemes(
    props: IAutoMovieJoinDialogueVisemes.IProps,
  ): IAutoMovieDialogueVisemeCompilation {
    return joinDialogueVisemesModule.joinDialogueVisemes(props);
  }

  /**
   * Masters a rendered mix to its integrated loudness and true-peak targets.
   * A mix below the loudness gate keeps its gain and carries a warning.
   * A measurable miss returns the closest master with an error.
   */
  export function masterProductionSound(
    props: IAutoMovieMasterProductionSound.IProps,
    work?: IAutoMovieWorkObserver,
  ): IAutoMovieResult<
    IAutoMovieRenderedProductionSound,
    IAutoMovieConstraintError
  > {
    return masterProductionSoundModule.masterProductionSound(props, work);
  }

  /** Number of frames `seconds` of lag need on each side of a measured span. */
  export function lipSyncWindowFrames(fps: number, seconds: number): number {
    return lipSyncWindowFramesModule.lipSyncWindowFrames(fps, seconds);
  }

  /** Measures how far a sound's level lies from the channel that moves with it. */
  export function measureLipSyncLag(
    props: IAutoMovieMeasureLipSyncLag.IProps,
  ): IAutoMovieMeasureLipSyncLag.IResult {
    return measureLipSyncLagModule.measureLipSyncLag(props);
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
    return soundOpeningModule.soundOpening(rig, values, sound);
  }

  /** Samples one dialogue line's linear RMS level on its film-frame clock. */
  export function dialogueFrameLevels(
    clock: IFrameClock,
    line: ILineFrames,
    samples: ArrayLike<number>,
  ): Float64Array {
    return dialogueFrameLevelsModule.dialogueFrameLevels(clock, line, samples);
  }

  /**
   * Maps IPA phoneme chunks to timed production visemes. A letter outside the alphabet and
   * a chunk without a span are passed over and named by a finding.
   */
  export function phonemesToVisemes(
    props: IAutoMovieProductionPhonemesToVisemes.IProps,
  ): IAutoMovieResult<IAutoMovieProductionViseme[], IAutoMovieConstraintError> {
    return phonemesToVisemesModule.phonemesToVisemes(props);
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
    return soundSpectrogramModule.soundSpectrogram(pcm, width, height, channels);
  }

  /** Produces a waveform raster of the loudest channel, of two by default. */
  export function soundWaveform(
    pcm: Float32Array<ArrayBufferLike>,
    width: number = AutoMovieFilmProductionSoundEvidenceRasters.waveform.width,
    height: number = AutoMovieFilmProductionSoundEvidenceRasters.waveform
      .height,
    channels: number = 2,
  ): IAutoMovieProductionSoundRaster {
    return soundWaveformModule.soundWaveform(pcm, width, height, channels);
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
    return speechEndFrameModule.speechEndFrame(clock, startFrame, samples);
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
    work?: IAutoMovieWorkObserver,
  ): IAutoMovieResult<
    IAutoMovieRenderedProductionSound,
    IAutoMovieConstraintError
  > {
    return renderProductionSoundModule.renderProductionSound(props, work);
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
    return createLoudnessMeterModule.createLoudnessMeter(channels, sampleRate);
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
    return listFilmRecordings(props);
  }

  /** The recordings that a film's soundtrack needs. */
  export type IRecordingList = IFilmRecordingList;

  /** The entries of a list of recordings. */
  export namespace IRecordingList {
    /** A line that needs its recording. */
    export type ILine = IFilmRecordingList.ILine;

    /** An asset that a cue or event plays. */
    export type IAsset = IFilmRecordingList.IAsset;
  }

  /**
   * Pre-resolves JSON-serializable spatial trajectories, room spans, and
   * findings for authored sound items declaring a `source` without an explicit
   * `place`, for mixing across a process boundary without a live production
   * reader.
   *
   * Returns `undefined` with zero production reads when no item needs source
   * resolution.
   */
  export function prepareSoundSources(
    props: IPrepareSoundSourcesProps,
  ): IAutoMovieMixFilmSound.ISourcePreparation | undefined {
    return prepareFilmSoundSources(props);
  }

  /** Inputs for serializable spatial sound source preparation. */
  export type IPrepareSoundSourcesProps = prepareFilmSoundSources.IProps;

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
    work?: IAutoMovieWorkObserver,
  ): IAutoMovieResult<
    IMixedFilm,
    IAutoMovieVideoEncodingError | IAutoMovieConstraintError
  > {
    return mixFilmModule.mixFilm(props, work);
  }

  /** A film's sound list on its clock, with the recordings it names. */
  export type IMixFilmProps = iMixFilmProps.IMixFilmProps;

  /** Report the authored or host failure at a film sound input that caused it. */
  export function filmSoundFinding(
    path: string,
    value: unknown,
    expected: string,
    reason: string,
    fix: string,
    filmTime?: number,
  ): IAutoMovieVideoEncodingError {
    return filmSoundFindingModule.filmSoundFinding(
      path,
      value,
      expected,
      reason,
      fix,
      filmTime,
    );
  }

  /** Decoded recordings, each with the findings of its reader. */
  export type IRecordings = IFilmRecordings;

  /** The recordings of lines and assets. */
  export namespace IRecordings {
    /** The recording of a line. */
    export type ILine = IFilmRecordings.ILine;

    /** The recording of a cue or an event. */
    export type IAsset = IFilmRecordings.IAsset;
  }

  /** The mastered soundtrack before it is stored in a file. */
  export type IMixedFilm = iMixedFilm.IMixedFilm;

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
    return measureDialogueLipSyncModule.measureDialogueLipSync(props);
  }

  /** What measuring the lip-sync of adopted dialogue reads. */
  export type IMeasureDialogueLipSyncProps = iMeasureDialogueLipSyncProps.IMeasureDialogueLipSyncProps;

  /**
   * Resolves Film's inferred performance timing policy for a score grace step
   * whose source declaration omits explicit timing (`steal-time-previous`,
   * `steal-time-following`, `make-time`).
   *
   * Structurally compatible with Exchange's `IGraceTimingPolicy` callback so a
   * production caller may pass `AutoMovieFilmSound.resolveScoreGraceTiming`
   * directly without duplicating timing heuristics or guessing a missing tempo.
   */
  export function resolveScoreGraceTiming(
    context: IScoreGraceTimingContext,
    options?: IScoreGraceTimingOptions,
  ): IScoreGraceTimingDecision | null {
    return resolveScoreGraceTimingModule.resolveScoreGraceTiming(context, options);
  }

  /** Literal score context supplied for one unstated grace step. */
  export type IScoreGraceTimingContext = resolveScoreGraceTimingModule.resolveScoreGraceTiming.IContext;

  /** Placement and tick duration returned by Film's inferred grace timing policy. */
  export type IScoreGraceTimingDecision = resolveScoreGraceTimingModule.resolveScoreGraceTiming.IDecision;

  /** Optional arithmetic parameters overriding Film's default grace timing shares. */
  export type IScoreGraceTimingOptions = resolveScoreGraceTimingModule.resolveScoreGraceTiming.IOptions;
}
