import {
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionSoundEvent,
  type IAutoMovieApplyInteriorAcousticResponse,
  type IAutoMovieConstraintError,
  type IAutoMovieDeriveSoundPropagation,
  type IAutoMovieDialogueActivityRange,
  type IAutoMovieDialogueExpressionLayers,
  type IAutoMovieDialogueMouth,
  type IAutoMovieDialogueVisemeCompilation,
  type IAutoMovieDialogueVisemeTimeline,
  type IAutoMovieHumanVisemeWeights,
  type IAutoMovieJoinDialogueVisemes,
  type IAutoMovieLoudnessMeter,
  type IAutoMovieLowerFilmSoundEvents,
  type IAutoMovieMasterProductionSound,
  type IAutoMovieMeasureLipSyncLag,
  type IAutoMovieMixFilmSound,
  type IAutoMovieProductionPhonemesToVisemes,
  type IAutoMovieProductionSoundRaster,
  type IAutoMovieProductionViseme,
  type IAutoMovieRenderProductionSound,
  type IAutoMovieRenderedProductionSound,
  type IAutoMovieResult,
  type IAutoMovieSampleDialogueExpression,
  type IAutoMovieSampleDialogueMouth,
  type IAutoMovieSoundLayout,
} from "@automovie/interface";

import { soundEventTone as soundEventToneInternal } from "../internal/contact-foley/soundEventTone";
import { joinDialogueVisemes as joinDialogueVisemesInternal } from "../internal/dialogue-visemes/joinDialogueVisemes";
import { phonemesToVisemes as phonemesToVisemesInternal } from "../internal/dialogue-visemes/phonemesToVisemes";
import { sampleDialogueExpression as sampleDialogueExpressionInternal } from "../internal/dialogue-visemes/sampleDialogueExpression";
import { sampleDialogueMouth as sampleDialogueMouthInternal } from "../internal/dialogue-visemes/sampleDialogueMouth";
import { sampleDialogueVisemeWeights as sampleDialogueVisemeWeightsInternal } from "../internal/dialogue-visemes/sampleDialogueVisemeWeights";
import { applyInteriorAcousticResponse as applyInteriorAcousticResponseInternal } from "../internal/interior-acoustics/applyInteriorAcousticResponse";
import { lipSyncWindowFrames as lipSyncWindowFramesInternal } from "../internal/lip-sync/lipSyncWindowFrames";
import { measureLipSyncLag as measureLipSyncLagInternal } from "../internal/lip-sync/measureLipSyncLag";
import { createLoudnessMeter as createLoudnessMeterInternal } from "../internal/loudness-metering/createLoudnessMeter";
import { masterProductionSound as masterProductionSoundInternal } from "../internal/sound-limiting/masterProductionSound";
import { dialogueActivity as dialogueActivityInternal } from "../internal/sound-mixing/dialogueActivity";
import { dialogueEnvelopeJaws as dialogueEnvelopeJawsInternal } from "../internal/sound-mixing/dialogueEnvelopeJaws";
import { dialogueFrameLevels as dialogueFrameLevelsInternal } from "../internal/sound-mixing/dialogueFrameLevels";
import { speechEndFrame as speechEndFrameInternal } from "../internal/sound-mixing/speechEndFrame";
import { lowerFilmSoundEvents as lowerFilmSoundEventsInternal } from "../internal/sound-planning/lowerFilmSoundEvents";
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

  /** Timeline and film frame used to sample viseme weights. */
  export interface IVisemeFrame {
    /** Borrowed joined dialogue viseme timeline. */
    timeline: IAutoMovieDialogueVisemeTimeline;
    /** Film-global frame, which may be fractional. */
    frame: number;
    /** Film frames per second. */
    fps: number;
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

  /**
   * Computes the opening of a human adult's jaw in millimetres for every frame of
   * a line, in proportion to `dialogueActivity`.
   */
  export function dialogueEnvelopeJaws(
    levels: ArrayLike<number>,
    range?: IAutoMovieDialogueActivityRange,
  ): number[] {
    return dialogueEnvelopeJawsInternal(levels, range);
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
   * Lowers the events and footfalls a film's played shots realize onto its
   * frame grid, heard from each shot's camera, for render's `mixFilmSound`.
   *
   * The frame count is a nonnegative safe integer. An entry that extends past
   * the film contributes only the events on frames the film actually draws.
   *
   * @throws {Error} When the frame clock is invalid, an entry plays an
   *   undeclared shot, or the compiled shot's sound evidence is inconsistent.
   */
  export function lowerFilmSoundEvents(
    props: IAutoMovieLowerFilmSoundEvents.IProps,
  ): IAutoMovieMixFilmSound.IEvents {
    const lowered: IAutoMovieResult<
      IAutoMovieMixFilmSound.IEvents,
      IAutoMovieConstraintError,
      IAutoMovieMixFilmSound.IEvents | null
    > = lowerFilmSoundEventsInternal(props);
    if (lowered.success) return lowered.value;
    throw new Error(lowered.errors[0]!.reason);
  }

  /** Lower independent played events and retain findings from refused sounds. */
  export function prepareFilmSoundEvents(
    props: IAutoMovieLowerFilmSoundEvents.IProps,
  ): IAutoMovieResult<
    IAutoMovieMixFilmSound.IEvents,
    IAutoMovieConstraintError,
    IAutoMovieMixFilmSound.IEvents | null
  > {
    return lowerFilmSoundEventsInternal(props);
  }

  /** Masters a rendered mix to its integrated loudness and true-peak targets. */
  export function masterProductionSound(
    props: IAutoMovieMasterProductionSound.IProps,
  ): IAutoMovieRenderedProductionSound {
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

  /** Samples one dialogue line's linear RMS level on its film-frame clock. */
  export function dialogueFrameLevels(
    clock: IFrameClock,
    line: ILineFrames,
    samples: ArrayLike<number>,
  ): Float64Array {
    return dialogueFrameLevelsInternal(clock, line, samples);
  }

  /** Maps admitted IPA phoneme chunks to timed production visemes. */
  export function phonemesToVisemes(
    props: IAutoMovieProductionPhonemesToVisemes.IProps,
  ): IAutoMovieProductionViseme[] {
    return phonemesToVisemesInternal(props);
  }

  /**
   * Returns the deterministic tone assigned to one production sound event.
   *
   * Every kind but `contact` is a fixed tone the mixer shapes with its shared
   * envelope. `contact` returns the default contact, one `"soft"` participant
   * of 0.3 m struck at 1 m/s, whose modes already carry their own decay; the
   * mixer plays each contact event's own planned `contact` quantities.
   */
  export function soundEventTone(
    kind: IAutoMovieProductionSoundEvent["kind"],
    t: number,
    normalized: number,
    noise: number,
  ): number {
    return soundEventToneInternal(kind, t, normalized, noise);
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

  /** Converts an admitted speech sample count to its exclusive end frame. */
  export function speechEndFrame(
    clock: IFrameClock,
    startFrame: number,
    samples: number,
  ): number {
    return speechEndFrameInternal(clock, startFrame, samples);
  }

  /** Renders an admitted production sound plan into fresh interleaved PCM. */
  export function renderProductionSound(
    props: IAutoMovieRenderProductionSound.IProps,
  ): IAutoMovieResult<
    IAutoMovieRenderedProductionSound,
    IAutoMovieConstraintError
  > {
    return renderProductionSoundInternal(props);
  }

  /** Samples one actor's dialogue expression at an arbitrary film second. */
  export function sampleDialogueExpression(
    props: IAutoMovieSampleDialogueExpression.IProps,
  ): IAutoMovieDialogueExpressionLayers {
    return sampleDialogueExpressionInternal(props);
  }

  /** Samples one actor's dialogue mouth at an arbitrary film second. */
  export function sampleDialogueMouth(
    props: IAutoMovieSampleDialogueMouth.IProps,
  ): IAutoMovieDialogueMouth {
    return sampleDialogueMouthInternal(props);
  }

  /** Samples the viseme weights active at an arbitrary film second. */
  export function sampleDialogueVisemeWeights(
    props: IVisemeFrame,
  ): IAutoMovieHumanVisemeWeights {
    return sampleDialogueVisemeWeightsInternal(props);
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
}
