import {
  IAutoMovieAcousticResponseProfile,
  IAutoMovieAnalysisMetric,
  IAutoMovieAnalysisRun,
  IAutoMovieCamera,
  IAutoMovieCompiledShotSource,
  IAutoMovieFilmTimeline,
  IAutoMovieFilmTimelineSegment,
  IAutoMovieProductionAcousticResponse,
  IAutoMovieProductionDialogueLine,
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionSoundCue,
  IAutoMovieProductionSoundEvent,
  IAutoMovieProductionSoundPlan,
  IAutoMovieShotContract,
  IAutoMovieShotEventContract,
  IAutoMovieSoundPropagationProfile,
  IAutoMovieVector3,
  type AutoMovieViseme,
  type IAutoMovieAcousticReceiver,
  type IAutoMovieAcousticSource,
  type IAutoMovieApplyInteriorAcousticResponse,
  type IAutoMovieDeriveInteriorAcousticResponse,
  type IAutoMovieDeriveProductionSoundPlan,
  type IAutoMovieDeriveSoundPropagation,
  type IAutoMovieDialogueExpressionLayers,
  type IAutoMovieDialogueMouth,
  type IAutoMovieDialogueMouthRange,
  type IAutoMovieDialogueMouthTrack,
  type IAutoMovieDialogueSpeakerBinding,
  type IAutoMovieDialogueVisemeCompilation,
  type IAutoMovieDialogueVisemeTimeline,
  type IAutoMovieFootfall,
  type IAutoMovieHumanVisemeWeights,
  type IAutoMovieJoinDialogueVisemes,
  type IAutoMovieLoudnessMeter,
  type IAutoMovieMasterProductionSound,
  type IAutoMovieMeasureLipSyncLag,
  type IAutoMovieModel,
  type IAutoMoviePreparedSpace,
  type IAutoMovieProductionPhonemeChunk,
  type IAutoMovieProductionPhonemesToVisemes,
  type IAutoMovieProductionSoundAnalysis,
  type IAutoMovieProductionSoundRaster,
  type IAutoMovieProductionViseme,
  type IAutoMovieRandom,
  type IAutoMovieRenderProductionSound,
  type IAutoMovieRenderedProductionSound,
  type IAutoMovieResolvedCamera,
  type IAutoMovieSampleDialogueExpression,
  type IAutoMovieSampleDialogueMouth,
  type IAutoMovieSampledChannel,
} from "@automovie/interface";

import { AutoMovieEngineAnalysis } from "../analysis/AutoMovieEngineAnalysis";
import { AutoMovieEngineCamera } from "../film/AutoMovieEngineCamera";
import { AutoMovieEngineFraming } from "../film/AutoMovieEngineFraming";
import { AutoMovieEngineProduction } from "../film/AutoMovieEngineProduction";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineRandom } from "../random";
import type { IProductionContactVoice } from "../internal/contact-foley/IProductionContactVoice";
import { productionContactVoice } from "../internal/contact-foley/productionContactVoice";
import { sampleProductionContactTone } from "../internal/contact-foley/sampleProductionContactTone";
import { completeTruePeakMeasurement } from "../internal/sound-limiting/completeTruePeakMeasurement";
import { limitTruePeak } from "../internal/sound-limiting/limitTruePeak";
import type { ISoundSubjectSample } from "../internal/spatial-sound/ISoundSubjectSample";
import { prepareSampleSoundSubject } from "../internal/spatial-sound/prepareSampleSoundSubject";
import { AutoMovieEngineSequence } from "../resolve/AutoMovieEngineSequence";
import { AutoMovieEngineSpace } from "../space/AutoMovieEngineSpace";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineSha256DigestPattern } from "../validation/AutoMovieEngineSha256DigestPattern";
import { AutoMovieEngineLipSync } from "./AutoMovieEngineLipSync";
import { AutoMovieEngineProductionSoundEvidenceRasters } from "./AutoMovieEngineProductionSoundEvidenceRasters";
import { AUTOMOVIE_COARTICULATION } from "../internal/dialogue-visemes/AUTOMOVIE_COARTICULATION";
import { AUTOMOVIE_DIALOGUE_ENVELOPE_JAW } from "../internal/sound-mixing/AUTOMOVIE_DIALOGUE_ENVELOPE_JAW";
import { AUTOMOVIE_IPA_VISEMES } from "../internal/dialogue-visemes/AUTOMOVIE_IPA_VISEMES";
import { AUTOMOVIE_TRUE_PEAK_LIMITER } from "../internal/sound-limiting/AUTOMOVIE_TRUE_PEAK_LIMITER";
import { AUTOMOVIE_TRUE_PEAK_PHASES } from "../internal/sound-limiting/AUTOMOVIE_TRUE_PEAK_PHASES";
import { analyzeProductionSound } from "../internal/sound-limiting/analyzeProductionSound";
import { assertProductionScoreDucking } from "../internal/sound-mixing/assertProductionScoreDucking";
import { deriveProductionSoundContact } from "../internal/contact-foley/deriveProductionSoundContact";
import { levelProductionDialogueLine } from "../internal/sound-mixing/levelProductionDialogueLine";
import { mixProductionRoomTone } from "../internal/room-tone/mixProductionRoomTone";
import { prepareDeriveProductionSoundFootfall } from "../internal/contact-foley/prepareDeriveProductionSoundFootfall";
import { productionCaptionDialogueLine } from "../internal/sound-mixing/productionCaptionDialogueLine";
import { productionScoreDuckingEnvelope } from "../internal/sound-mixing/productionScoreDuckingEnvelope";
import { resolveProductionLoudness } from "../internal/sound-limiting/resolveProductionLoudness";
import { resolveProductionSoundEventCues } from "../internal/sound-mixing/resolveProductionSoundEventCues";
import { setPixel } from "../internal/sound-limiting/setPixel";
import { truePeakBetween } from "../internal/sound-limiting/truePeakBetween";

/** Deterministic sound planning, synthesis, dialogue and analysis operations. */
export namespace AutoMovieEngineSound {
  /** Film clock consumed by sound frame calculations. */
  export interface IFrameClock {
    /** Film frames per second. */
    fps: number;
    /** Optional exact rational representation of the film rate. */
    frameRate?: IAutoMovieProductionFrameRate;
    /** Production sound sample rate, fixed at 48 kHz. */
    sampleRate: 48_000;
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
  ): Float32Array<ArrayBufferLike> {
    if (props.channels <= 0)
      throw new Error("acoustic response channels must be positive");
    if (props.sampleRate <= 0)
      throw new Error("acoustic response sample rate must be positive");
    if (props.samples.length % props.channels !== 0)
      throw new Error("acoustic response PCM must contain complete frames");
    if (props.samples.length === 0)
      throw new Error("acoustic response PCM must not be empty");

    if (!props.response.success)
      throw new Error(
        `cannot mix ${props.response.type} room response: ${props.response.reason}`,
      );
    if (props.response.path === "outdoor")
      return Float32Array.from(props.samples);
    if (props.response.path === "different-room") {
      const gain: number | null = props.response.transmissionGain;
      if (gain === null || gain < 0 || gain > 1)
        throw new Error(
          "different-room response needs a transmission gain in [0, 1]",
        );
      return Float32Array.from(
        props.samples,
        (sample: number): number => sample * gain,
      );
    }

    const reverberation: number | null = props.response.reverberationTimeSeconds;
    const ratio: number | null = props.response.directToDiffuseRatio;
    if (reverberation === null || reverberation <= 0)
      throw new Error("same-room response needs a positive reverberation time");
    if (ratio === null || ratio <= 0)
      throw new Error(
        "same-room response needs a positive direct-to-diffuse ratio",
      );
    const interval: number = Math.max(
      1,
      Math.round(TAP_INTERVAL_SECONDS * props.sampleRate),
    );
    const tail: number = Math.min(MAX_TAIL_SECONDS, reverberation);
    const taps: number = Math.min(
      MAX_TAPS,
      Math.floor((tail * props.sampleRate) / interval),
    );
    const output: Float32Array<ArrayBuffer> = new Float32Array(
      props.samples.length + taps * interval * props.channels,
    );
    output.set(props.samples);
    const wetGain: number = Math.min(1, 1 / Math.sqrt(ratio));
    for (let tap: number = 1; tap <= taps; ++tap) {
      const seconds: number = (tap * interval) / props.sampleRate;
      const gain: number = wetGain * Math.pow(10, (-3 * seconds) / reverberation);
      const offset: number = tap * interval * props.channels;
      for (let index: number = 0; index < props.samples.length; ++index)
        output[index + offset] += props.samples[index]! * gain;
    }
    return output;
  }

  /** Checks raster input dimensions and PCM before a sound image is emitted. */
  export function assertRasterInput(
    pcm: Float32Array,
    width: number,
    height: number,
    source: string,
  ): void {
    if (
      !Number.isSafeInteger(width) ||
      !Number.isSafeInteger(height) ||
      width <= 0 ||
      height <= 0 ||
      !Number.isSafeInteger(width * height * 4)
    )
      throw new Error(
        "Sound evidence raster dimensions must be positive integers with a safe RGBA byte count.",
      );
    if (pcm.length % 2 !== 0)
      throw new Error(`Production ${source} requires interleaved stereo PCM.`);
  }

  /** Computes a dialogue jaw opening from one frame's linear RMS level. */
  export function dialogueEnvelopeJaw(level: number): number {
    if (level <= 0) return 0;
    const dbfs: number = 20 * Math.log10(level);
    return (
      AUTOMOVIE_DIALOGUE_ENVELOPE_JAW.maximumOpeningMm *
      Math.min(1, Math.max(0, (dbfs - AUTOMOVIE_DIALOGUE_ENVELOPE_JAW.floorDbfs) / (AUTOMOVIE_DIALOGUE_ENVELOPE_JAW.fullDbfs - AUTOMOVIE_DIALOGUE_ENVELOPE_JAW.floorDbfs)))
    );
  }

  /** Derives the selected room-path response from a request and profile. */
  export function deriveInteriorAcousticResponse(
    props: IAutoMovieDeriveInteriorAcousticResponse.IProps,
  ): IAutoMovieProductionAcousticResponse {
    if (AutoMovieEngineSha256DigestPattern.test(props.inputRevision) === false)
      throw new Error(
        "acoustic response input revision must be a SHA-256 digest",
      );
    if (props.sourceSpace === null && props.listenerSpace === null)
      return {
        success: true,
        path: "outdoor",
        profile: props.profile.id,
        inputRevision: props.inputRevision,
        reverberationTimeSeconds: null,
        directToDiffuseRatio: null,
        transmissionGain: null,
      };
    if (props.sourceSpace === null || props.listenerSpace === null)
      return {
        success: false,
        type: "unsupported",
        path: null,
        reason:
          "source and listener room binding is incomplete; one endpoint is indoors and the other is unresolved",
      };
    const path: Exclude<
      IAutoMovieProductionAcousticResponse["path"],
      "outdoor" | null
    > =
      props.sourceSpace === props.listenerSpace
        ? "same-room"
        : "different-room";
    if (props.profile.kind === "adopted-response")
      return {
        success: false,
        type: "not-run",
        path,
        reason:
          "the selected adopted response must be decoded and mapped before the engine can consume it",
      };
    if (props.profile.solver !== "sabine-broadband-v1")
      throw new Error("acoustic response solver is unsupported");
    if (props.request === null)
      return {
        success: false,
        type: "not-run",
        path,
        reason: `space "${props.sourceSpace}" has no adopted acoustic analysis input`,
      };
    if (props.request.subject !== props.sourceSpace)
      throw new Error(
        `acoustic request subject "${props.request.subject}" does not match source space "${props.sourceSpace}"`,
      );
    if (props.request.inputRevision !== props.inputRevision)
      throw new Error(
        "acoustic request revision does not match the event input revision",
      );

    const analysis: IAutoMovieAnalysisRun = AutoMovieEngineAnalysis.acoustics({
      request: props.request,
    });
    // The bounded acoustic analyzer always seals a solved run; unsupported
    // individual facts are metric gaps inside that solved outcome.
    const metrics: IAutoMovieAnalysisMetric[] = (
      analysis.outcome as Extract<
        IAutoMovieAnalysisRun["outcome"],
        { success: true }
      >
    ).metrics;
    if (path === "same-room") {
      const reverberation: number | null = metricValue(
        metrics,
        "room.reverberationTime",
      );
      const roomConstant: number | null = metricValue(metrics, "room.constant");
      if (reverberation === null || roomConstant === null)
        return {
          success: false,
          type: "unsupported",
          path,
          // The analyzer derives both diffuse-field metrics from one room
          // constant, so they gap together and share the reverberation reason.
          reason: metricGap(metrics, "room.reverberationTime"),
        };
      if (
        props.request.sources.length !== 1 ||
        props.request.receivers.length !== 1
      )
        return {
          success: false,
          type: "unsupported",
          path,
          reason:
            "an audible same-room response requires exactly one event source and one listener receiver",
        };
      const source: IAutoMovieAcousticSource = props.request.sources[0]!;
      const receiver: IAutoMovieAcousticReceiver = props.request.receivers[0]!;
      const distance: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(receiver.position, source.position),
      );
      const direct: number =
        source.directivity / (4 * Math.PI * distance * distance);
      const diffuse: number = 4 / roomConstant;
      return {
        success: true,
        path,
        profile: props.profile.id,
        inputRevision: props.inputRevision,
        reverberationTimeSeconds: reverberation,
        directToDiffuseRatio: direct / diffuse,
        transmissionGain: null,
      };
    }

    const transmissionLoss: number | null = metricValue(
      metrics,
      "partition.compositeTransmissionLoss",
    );
    if (transmissionLoss === null)
      return {
        success: false,
        type: "unsupported",
        path,
        reason: metricGap(metrics, "partition.compositeTransmissionLoss"),
      };
    return {
      success: true,
      path,
      profile: props.profile.id,
      inputRevision: props.inputRevision,
      reverberationTimeSeconds: null,
      directToDiffuseRatio: null,
      transmissionGain: Math.pow(10, -transmissionLoss / 20),
    };
  }

  /** Derives distance, arrival and spectral propagation for a sound cue. */
  export function deriveSoundPropagation(
    props: IAutoMovieDeriveSoundPropagation.IProps,
  ): NonNullable<IAutoMovieProductionSoundEvent["propagation"]> {
    assertFiniteNonnegative(props.distanceMeters, "sound propagation distance");
    assertInteger(props.emissionFrame, "sound propagation emission frame", 0);
    assertInteger(
      props.segmentEndFrame,
      "sound propagation segment end frame",
      props.emissionFrame + 1,
    );
    assertFinitePositive(props.fps, "sound propagation frame rate");
    assertInteger(props.totalFrames, "sound propagation total frames", 1);
    if (props.emissionFrame >= props.totalFrames)
      throw new Error("sound propagation emission frame lies outside the film");
    if (props.segmentEndFrame > props.totalFrames)
      throw new Error("sound propagation segment end lies outside the film");
    assertFinitePositive(
      props.profile.speedOfSoundMetersPerSecond,
      "sound propagation speed",
    );
    if (props.profile.distanceGain.kind !== "softened-inverse-square-v1")
      throw new Error("sound propagation distance-gain law is unsupported");
    assertFiniteNonnegative(
      props.profile.distanceGain.coefficient,
      "sound propagation distance coefficient",
    );
    if (
      props.profile.assumptions.length === 0 ||
      props.profile.assumptions.some(
        (assumption: string): boolean => assumption.trim().length === 0,
      )
    )
      throw new Error(
        "sound propagation profile must state non-blank physical assumptions",
      );
    if (
      props.profile.segmentBoundary !== "carry-across-cut" &&
      props.profile.segmentBoundary !== "trim-at-segment"
    )
      throw new Error("sound propagation segment-boundary policy is unsupported");

    const delaySeconds: number =
      props.distanceMeters / props.profile.speedOfSoundMetersPerSecond;
    const arrivalFrame: number =
      props.emissionFrame + Math.round(delaySeconds * props.fps);
    if (arrivalFrame >= props.totalFrames)
      throw new Error(
        `sound propagation arrival frame ${arrivalFrame} lies outside the ${props.totalFrames}-frame film`,
      );
    const crossed: boolean = arrivalFrame >= props.segmentEndFrame;
    const boundary: NonNullable<
      IAutoMovieProductionSoundEvent["propagation"]
    >["boundary"] = crossed
      ? props.profile.segmentBoundary === "carry-across-cut"
        ? "carried-across-cut"
        : "trimmed-at-segment"
      : "inside-segment";

    let highFrequencyGain: number | null;
    if (props.profile.spectral.kind === "none") highFrequencyGain = null;
    else if (props.profile.spectral.kind === "broadband-high-frequency-v1") {
      assertFiniteNonnegative(
        props.profile.spectral.absorptionDbPerMeter,
        "sound propagation high-frequency absorption",
      );
      highFrequencyGain = Math.pow(
        10,
        (-props.profile.spectral.absorptionDbPerMeter * props.distanceMeters) /
          20,
      );
    } else throw new Error("sound propagation spectral law is unsupported");

    return {
      profile: props.profile.id,
      arrivalFrame,
      arrivalTimeSeconds: arrivalFrame / props.fps,
      distanceGain:
        1 /
        (1 +
          props.profile.distanceGain.coefficient *
            props.distanceMeters *
            props.distanceMeters),
      highFrequencyGain,
      boundary,
    };
  }

  /**
   * Lowers production events, recorded footfalls and authored cues onto the
   * film sound clock.
   */
  export function deriveProductionSoundPlan(
    props: IAutoMovieDeriveProductionSoundPlan.IProps,
  ): IAutoMovieProductionSoundPlan {
    const scoreDucking: IAutoMovieProductionSoundPlan["scoreDucking"] =
      props.scoreDucking;
    assertProductionScoreDucking(scoreDucking);
    const events: IAutoMovieProductionSoundPlan["events"] = [];
    const modelSizes: Map<IAutoMovieModel, number | null> = new Map();
    function modelSize(model: IAutoMovieModel): number | null {
      const known: number | null | undefined = modelSizes.get(model);
      if (known !== undefined) return known;
      const extent = AutoMovieEngineFraming.computeModelRestExtent(model);
      const size: number | null =
        extent === null
          ? null
          : Math.max(
              extent.max.x - extent.min.x,
              extent.max.y - extent.min.y,
              extent.max.z - extent.min.z,
            );
      modelSizes.set(model, size);
      return size;
    }
    props.timeline.segments.forEach(
      (segment: IAutoMovieFilmTimelineSegment, segmentIndex: number): void => {
        const contract: IAutoMovieShotContract | undefined = props.contracts.get(
          segment.shot,
        );
        const compiled: IAutoMovieCompiledShotSource | undefined =
          props.compiled.get(segment.shot);
        if (contract === undefined || compiled === undefined)
          throw new Error(
            `Sound planning requires current contract and compiled source for shot "${segment.shot}".`,
          );
        const camera: IAutoMovieCamera | undefined = compiled.scene.cameras.find(
          (candidate: IAutoMovieCamera): boolean =>
            candidate.id === compiled.shot.camera,
        );
        if (camera === undefined)
          throw new Error(
            `Sound planning cannot find shot "${segment.shot}" camera "${compiled.shot.camera}".`,
          );
        const view: IAutoMovieCamera = camera;
        const motion: IAutoMovieCompiledShotSource["shot"]["cameraMotion"] =
          compiled.shot.cameraMotion;
        const listenerAt: (time: number) => IAutoMovieResolvedCamera =
          AutoMovieEngineCamera.prepareResolveCameraAt(
            view.transform,
            motion,
            view.id,
          );
        const objects = AutoMovieEngineSequence.prepareSampleClipSequence(
          compiled.shot.objectMotions,
        );
        const subjectReaders: Map<string, ReturnType<typeof prepareSampleSoundSubject>> =
          new Map();
        function subjectReader(subject: string): ReturnType<typeof prepareSampleSoundSubject> {
          let read = subjectReaders.get(subject);
          if (read === undefined) {
            read = prepareSampleSoundSubject(compiled!, subject, objects.keys);
            subjectReaders.set(subject, read);
          }
          return read;
        }
        // Every audible occurrence lowers through the same listener, spatial
        // spread and propagation, whether a contract declared it or the
        // performance recorded a footfall.
        function lower(occurrence: IAutoMovieSoundOccurrence): void {
          const sourceFrame: number = Math.round(
            occurrence.time * props.timeline.fps,
          );
          if (
            sourceFrame < segment.sourceInFrame ||
            sourceFrame >= segment.sourceOutFrame
          )
            return;
          const frame: number =
            segment.startFrame + sourceFrame - segment.sourceInFrame;
          const listener: IAutoMovieResolvedCamera = listenerAt(occurrence.time);
          const { mass, contact: readContact }: IAutoMovieReadSoundOccurrence =
            occurrence.read();
          const emitter: IAutoMovieVector3 = mass.centroid;
          const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            emitter,
            listener.position,
          );
          const distanceMeters: number = AutoMovieEngineVector3.length(delta);
          const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.inverse(listener.rotation),
            delta,
          );
          // The listener is not `distanceMeters` from a source that has size: it is
          // that far from the CENTROID. Substituting the root-mean-square
          // source/listener distance is the whole of the extended-source model, and
          // it serves the pan and the attenuation from one number.
          const spreadRadiusMeters: number = Math.sqrt(mass.variance);
          const rmsDistanceMeters: number = Math.hypot(
            distanceMeters,
            spreadRadiusMeters,
          );
          const contact: IAutoMovieProductionSoundEvent.IContact | undefined =
            readContact?.();
          events.push({
            id: `${segmentIndex}:${segment.shot}:${occurrence.id}`,
            shot: segment.shot,
            event: occurrence.id,
            kind: occurrence.kind,
            frame,
            timeSeconds: frame / props.timeline.fps,
            emitter,
            listener: listener.position,
            distanceMeters,
            memberCount: mass.count,
            spreadRadiusMeters,
            densityGain: Math.sqrt(mass.count),
            pan: AutoMovieEngineMath.clamp(local.x / Math.max(rmsDistanceMeters, 1e-9), -1, 1),
            attenuation: 1 / (1 + 0.08 * rmsDistanceMeters * rmsDistanceMeters),
            ...(props.propagationProfile === undefined
              ? {}
              : {
                  propagation: deriveSoundPropagation({
                    distanceMeters: rmsDistanceMeters,
                    emissionFrame: frame,
                    segmentEndFrame: segment.endFrame,
                    fps: props.timeline.fps,
                    totalFrames: props.timeline.totalFrames,
                    profile: props.propagationProfile,
                  }),
                }),
            ...(contact === undefined ? {} : { contact }),
            seed: soundSeed(
              `${props.timeline.inputFingerprint}|${segmentIndex}|${segment.shot}|${occurrence.id}|${frame}`,
            ),
          });
        }

        for (const sample of compiled.eventSamples) {
          const event: IAutoMovieShotEventContract | undefined =
            contract.events.find(
              (candidate: IAutoMovieShotEventContract): boolean =>
                candidate.id === sample.id,
            );
          if (event === undefined)
            throw new Error(
              `Compiled shot "${segment.shot}" sampled undeclared event "${sample.id}".`,
            );
          const subjects = event.subjects.map(subjectReader);
          lower({
            id: event.id,
            kind: event.kind,
            time: sample.time,
            read: (): IAutoMovieReadSoundOccurrence => {
              const channels: readonly (IAutoMovieSampledChannel | undefined)[] =
                objects.sample(sample.time);
              const current = subjects.map((read) => read(sample.time, channels));
              return {
                mass: resolveSourceMass(compiled, event.subjects, current),
                ...(event.kind === "contact"
                  ? {
                      contact: (): IAutoMovieProductionSoundEvent.IContact =>
                        deriveProductionSoundContact(
                          compiled,
                          event,
                          sample.time,
                          modelSize,
                          objects,
                          subjects,
                          current,
                        ),
                    }
                  : {}),
              };
            },
          });
        }

        const footfalls: readonly IAutoMovieFootfall[] =
          compiled.shot.footfalls ?? [];
        if (footfalls.length === 0) return;
        // One prepared space serves every footfall of the shot.
        const space: IAutoMovieCompiledShotSource["scene"]["space"] =
          compiled.scene.space;
        const prepared: IAutoMoviePreparedSpace | null =
          space === undefined || space === null
            ? null
            : AutoMovieEngineSpace.prepareSpace(space);
        const contact = prepareDeriveProductionSoundFootfall(compiled, prepared);
        for (const footfall of footfalls)
          lower({
            id: footfall.id,
            kind: "contact",
            time: footfall.time,
            read: (): IAutoMovieReadSoundOccurrence => ({
              mass: { centroid: footfall.point, count: 1, variance: 0 },
              contact: (): IAutoMovieProductionSoundEvent.IContact =>
                contact(footfall),
            }),
          });
      },
    );
    events.sort(
      (
        left: IAutoMovieProductionSoundEvent,
        right: IAutoMovieProductionSoundEvent,
      ): number =>
        left.frame - right.frame ||
        AutoMovieEngineText.compareCodeUnits(left.id, right.id),
    );

    const placements: IAutoMovieFilmTimeline["tracks"]["audio"] = [
      ...props.timeline.tracks.audio,
      ...resolveProductionSoundEventCues(props, events),
    ];
    const cues: IAutoMovieProductionSoundCue[] = placements.map(
      (
        cue: IAutoMovieFilmTimeline["tracks"]["audio"][number],
      ): IAutoMovieProductionSoundCue => ({
        id: cue.id,
        asset: cue.asset,
        startFrame: cue.startFrame,
        durationFrames: cue.durationFrames,
        sourceOffsetFrame: cue.sourceOffsetFrame,
        sourceDurationFrames: cue.sourceDurationFrames,
        gain: cue.gain,
        fadeInFrames: cue.fadeInFrames,
        fadeOutFrames: cue.fadeOutFrames,
        bus: cue.bus,
        seed: soundSeed(
          `${props.timeline.inputFingerprint}|cue|${cue.id}|${cue.asset}`,
        ),
      }),
    );

    return {
      version: 1,
      inputFingerprint: props.timeline.inputFingerprint,
      fps: props.timeline.fps,
      frameRate: props.timeline.frameRate,
      totalFrames: props.timeline.totalFrames,
      sampleRate: 48_000,
      channels: 2,
      ...(props.propagationProfile === undefined
        ? {}
        : {
            propagationProfile: clonePropagationProfile(props.propagationProfile),
          }),
      ...(props.acousticProfile === undefined
        ? {}
        : { acousticProfile: cloneAcousticProfile(props.acousticProfile) }),
      ...(scoreDucking === undefined
        ? {}
        : { scoreDucking: { ...scoreDucking } }),
      events,
      cues,
      dialogue: props.timeline.tracks.captions.map(
        (
          caption: IAutoMovieFilmTimeline["tracks"]["captions"][number],
        ): IAutoMovieProductionDialogueLine =>
          productionCaptionDialogueLine(props, caption),
      ),
    };
  }

  /** Binds timed visemes to the uniquely resolved dialogue speaker. */
  export function joinDialogueVisemes(
    props: IAutoMovieJoinDialogueVisemes.IProps,
  ): IAutoMovieDialogueVisemeCompilation {
    if (props.line.speaker === undefined)
      return {
        join: { success: false, reason: "speaker-not-declared" },
        timeline: null,
      };
    const bindings: IAutoMovieDialogueSpeakerBinding[] = props.bindings.filter(
      (binding: IAutoMovieDialogueSpeakerBinding): boolean =>
        binding.speaker === props.line.speaker,
    );
    if (bindings.length === 0)
      return {
        join: { success: false, reason: "speaker-actor-not-found" },
        timeline: null,
      };
    if (bindings.length > 1)
      return {
        join: { success: false, reason: "speaker-actor-ambiguous" },
        timeline: null,
      };
    const binding: IAutoMovieDialogueSpeakerBinding = bindings[0]!;
    if (props.visemes.length === 0)
      throw new Error(`dialogue line "${props.line.id}" has no viseme timing`);
    if (
      props.line.startFrame < 0 ||
      props.line.endFrame <= props.line.startFrame ||
      props.sourceSampleRate <= 0 ||
      props.fps <= 0
    )
      throw new Error(
        `dialogue line "${props.line.id}" has an invalid range or rate`,
      );

    function frame(sample: number): number {
      return (
        props.line.startFrame + (sample * props.fps) / props.sourceSampleRate
      );
    }
    const ranges: IAutoMovieDialogueMouthRange[] = [];
    let cursor: number = props.visemes[0]!.startSample;
    for (const [index, viseme] of props.visemes.entries()) {
      if (!VISEMES.has(viseme.viseme))
        throw new Error(
          `dialogue line "${props.line.id}" viseme[${index}] has unsupported mouth target "${String(viseme.viseme)}"`,
        );
      if (
        viseme.startSample < cursor ||
        viseme.startSample < 0 ||
        viseme.endSample <= viseme.startSample ||
        frame(viseme.endSample) > props.line.endFrame
      )
        throw new Error(
          `dialogue line "${props.line.id}" viseme[${index}] is outside or overlaps its emission range`,
        );
      if (viseme.startSample > cursor)
        ranges.push({
          startFrame: frame(cursor),
          endFrame: frame(viseme.startSample),
          viseme: "sil",
        });
      ranges.push({
        startFrame: frame(viseme.startSample),
        endFrame: frame(viseme.endSample),
        viseme: viseme.viseme,
      });
      cursor = viseme.endSample;
    }
    return {
      join: {
        success: true,
        actor: binding.actor,
        timing: "emission",
        composition: "mouth-layer-over-authored-expression",
      },
      timeline: { line: props.line.id, actor: binding.actor, ranges },
    };
  }

  /** Masters a rendered mix to its integrated loudness and true-peak targets. */
  export function masterProductionSound(
    props: IAutoMovieMasterProductionSound.IProps,
  ): IAutoMovieRenderedProductionSound {
    const { loudness }: IAutoMovieRenderedProductionSound = props.rendered;
    const mix: Float32Array = props.rendered.pcm;
    const mixLufs: number | null = integrated(mix);
    const pcm: Float32Array = mix.slice();
    let gainDb: number = 0;
    let limiterGainDb: number = 0;
    let measured: Parameters<typeof analyzeProductionSound>[3];
    if (mixLufs !== null) {
      gainDb = loudness.intent.integratedLufs - mixLufs;
      for (let attempt: number = 0; attempt < 5; ++attempt) {
        const gain: number = 10 ** (gainDb / 20);
        for (let index: number = 0; index < mix.length; ++index)
          pcm[index] = Math.fround(mix[index]! * gain);
        const limited: ReturnType<typeof limitTruePeak> = limitTruePeak({
          pcm,
          sampleRate: 48_000,
          ceilingDbtp: loudness.ceilingDbtp,
          lookAheadSeconds: AUTOMOVIE_TRUE_PEAK_LIMITER.lookAheadSeconds,
          releaseSeconds: AUTOMOVIE_TRUE_PEAK_LIMITER.releaseSeconds,
        });
        limiterGainDb = limited.gainDb;
        const integratedLufs: number | null = integrated(pcm);
        const miss: number =
          loudness.intent.integratedLufs - (integratedLufs ?? -Infinity);
        if (Math.abs(miss) <= 0.01 || attempt === 4) {
          measured = {
            integratedLufs,
            truePeakDbtp: peakDecibels(
              completeTruePeakMeasurement(pcm, limited.peak),
            ),
          };
          break;
        }
        gainDb += miss;
      }
    }

    const analysis: IAutoMovieProductionSoundAnalysis = analyzeProductionSound(
      props.plan,
      pcm,
      (frame: number): number =>
        AutoMovieEngineProduction.productionFrameBoundaryToGridTick({
          frame,
          frameRate: AutoMovieEngineProduction.resolveProductionFrameRate(
            props.plan,
          ),
          ticksPerSecond: props.plan.sampleRate,
          rounding: "nearest",
        }),
      measured,
    );
    if (
      mixLufs !== null &&
      (analysis.integratedLoudness === null ||
        Math.abs(analysis.integratedLoudness - loudness.intent.integratedLufs) >
          loudness.intent.toleranceLu)
    )
      throw new Error(
        `Production sound master measures ${analysis.integratedLoudness?.toFixed(2) ?? "below the absolute gate"} LUFS after a ${gainDb.toFixed(2)} dB gain and true-peak limiting to ${loudness.ceilingDbtp} dBTP, missing the ${loudness.intent.integratedLufs} LUFS target by more than ${loudness.intent.toleranceLu} LU.`,
      );
    return {
      pcm,
      analysis,
      loudness: { ...loudness, master: { mixLufs, gainDb, limiterGainDb } },
    };
  }

  /** Measures the relative timing of one dialogue line's mouth and level. */
  export function measureLipSyncLag(
    props: IAutoMovieMeasureLipSyncLag.IProps,
  ): IAutoMovieMeasureLipSyncLag.IResult {
    const length: number = props.mouth.length;
    if (props.level.length !== length || props.fps <= 0)
      throw new Error(
        `A lip-sync measurement needs mouth and level series of one length and a positive rate, not ${length} and ${props.level.length} frames at ${props.fps} fps.`,
      );
    const mouth: Float64Array | null = standardize(props.mouth);
    const level: Float64Array | null = standardize(props.level);
    if (mouth === null || level === null)
      return {
        lagFrames: 0,
        lagMilliseconds: 0,
        correlation: 0,
        verdict: "inconclusive",
      };

    const reach: number = Math.ceil(
      AutoMovieEngineLipSync.windowSeconds * props.fps,
    );
    let best: IMeasureLipSyncLagBest = {
      lag: 0,
      correlation: -Infinity,
    };
    for (let step: number = 0; step <= reach; ++step)
      for (const lag of step === 0 ? [0] : [-step, step]) {
        let sum: number = 0;
        let count: number = 0;
        for (
          let t: number = Math.max(0, -lag);
          t < Math.min(length, length - lag);
          ++t
        ) {
          sum += mouth[t]! * level[t + lag]!;
          ++count;
        }
        const correlation: number = count === 0 ? -Infinity : sum / count;
        if (correlation > best.correlation) best = { lag, correlation };
      }

    const milliseconds: number = (best.lag * 1000) / props.fps;
    return {
      lagFrames: best.lag,
      lagMilliseconds: milliseconds,
      correlation: best.correlation,
      verdict:
        best.correlation < AutoMovieEngineLipSync.minimumCorrelation
          ? "inconclusive"
          : milliseconds >= AutoMovieEngineLipSync.leadMilliseconds &&
              milliseconds <= AutoMovieEngineLipSync.lagMilliseconds
            ? "pass"
            : "fail",
    };
  }

  /** Samples one dialogue line's linear RMS level on its film-frame clock. */
  export function dialogueFrameLevels(
    clock: IFrameClock,
    line: ILineFrames,
    samples: ArrayLike<number>,
  ): Float64Array {
    function tick(frame: number): number {
      return AutoMovieEngineProduction.productionFrameBoundaryToGridTick({
        frame,
        frameRate: AutoMovieEngineProduction.resolveProductionFrameRate(clock),
        ticksPerSecond: clock.sampleRate,
        rounding: "nearest",
      });
    }
    const origin: number = tick(line.startFrame);
    const levels: Float64Array = new Float64Array(
      Math.max(0, line.endFrame - line.startFrame),
    );
    for (let index: number = 0; index < levels.length; ++index) {
      const from: number = tick(line.startFrame + index) - origin;
      const to: number = tick(line.startFrame + index + 1) - origin;
      let energy: number = 0;
      for (let at: number = from; at < Math.min(to, samples.length); ++at)
        energy += samples[at]! * samples[at]!;
      levels[index] = to > from ? Math.sqrt(energy / (to - from)) : 0;
    }
    return levels;
  }

  /** Maps admitted IPA phoneme chunks to timed production visemes. */
  export function phonemesToVisemes(
    props: IAutoMovieProductionPhonemesToVisemes.IProps,
  ): IAutoMovieProductionViseme[] {
    const output: IAutoMovieProductionViseme[] = [];
    props.chunks.forEach(
      (chunk: IAutoMovieProductionPhonemeChunk, index: number): void => {
        if (chunk.endSample <= chunk.startSample)
          throw new Error(
            `Phoneme chunk ${index} must span an increasing sample interval, not ${chunk.startSample} to ${chunk.endSample}.`,
          );
        const phonemes: string[] = tokenize(chunk.phonemes, index);
        const share: number =
          (chunk.endSample - chunk.startSample) / Math.max(1, phonemes.length);
        phonemes.forEach((phoneme: string, order: number): void => {
          output.push({
            phoneme,
            viseme: AUTOMOVIE_IPA_VISEMES[phoneme]!,
            startSample: chunk.startSample + share * order,
            endSample:
              order + 1 === phonemes.length
                ? chunk.endSample
                : chunk.startSample + share * (order + 1),
          });
        });
      },
    );
    return output;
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
    switch (kind) {
      case "contact":
        return sampleProductionContactTone(
          productionContactVoice(undefined, Infinity),
          t,
          noise,
        );
      case "arrival":
        return Math.sin(2 * Math.PI * (58 + 42 * normalized) * t);
      case "break":
        return noise * 0.9 + Math.sin(2 * Math.PI * 190 * t) * 0.3;
      case "reveal":
        return (
          Math.sin(2 * Math.PI * (220 + 440 * normalized) * t) * 0.7 +
          Math.sin(2 * Math.PI * 330 * t) * 0.3
        );
      case "transition":
        return noise * 0.25 + Math.sin(2 * Math.PI * 88 * t) * 0.5;
    }
  }

  /** Produces a spectrogram raster from mono or stereo production PCM. */
  export function soundSpectrogram(
    pcm: Float32Array<ArrayBufferLike>,
    width: number = AutoMovieEngineProductionSoundEvidenceRasters.spectrogram
      .width,
    height: number = AutoMovieEngineProductionSoundEvidenceRasters.spectrogram
      .height,
  ): IAutoMovieProductionSoundRaster {
    assertRasterInput(pcm, width, height, "spectrogram");
    const rgba: Uint8Array<ArrayBuffer> = new Uint8Array(width * height * 4);
    const frames: number = pcm.length / 2;
    const windowSize: number = 256;
    const halfWindow: number = windowSize / 2;
    // Every nonempty column includes its center tap. The first and last
    // columns therefore bound all tap offsets the raster will use.
    const lastCenter: number = Math.floor((frames * (width - 1)) / width);
    const firstOffset: number = Math.max(0, halfWindow - lastCenter);
    const endOffset: number = Math.min(windowSize, frames + halfWindow);
    const window: Float64Array = new Float64Array(endOffset - firstOffset);
    for (let tap: number = 0; tap < window.length; ++tap)
      window[tap] =
        0.5 - 0.5 * Math.cos((2 * Math.PI * (firstOffset + tap)) / 255);
    const phases: [cosine: Float64Array, sine: Float64Array][] = [];
    for (let x: number = 0; x < width; ++x) {
      const center: number = Math.floor((frames * x) / width);
      const levels: Map<number, number> = new Map();
      for (let y: number = 0; y < height; ++y) {
        const bin: number = 1 + Math.floor(((height - 1 - y) * 127) / height);
        let level: number | undefined = levels.get(bin);
        if (level === undefined) {
          let real: number = 0;
          let imaginary: number = 0;
          if (window.length !== 0) {
            let phase = phases[bin];
            if (phase === undefined) {
              const cosine: Float64Array = new Float64Array(window.length);
              const sine: Float64Array = new Float64Array(window.length);
              for (let tap: number = 0; tap < window.length; ++tap) {
                const angle: number =
                  (2 * Math.PI * bin * (firstOffset + tap)) / windowSize;
                cosine[tap] = Math.cos(angle);
                sine[tap] = Math.sin(angle);
              }
              phase = [cosine, sine];
              phases[bin] = phase;
            }
            const [cosine, sine] = phase;
            const start: number = Math.max(0, halfWindow - center);
            const end: number = Math.min(
              windowSize,
              frames - center + halfWindow,
            );
            for (let offset: number = start; offset < end; ++offset) {
              const sample: number = center + offset - halfWindow;
              const mono: number =
                (pcm[sample * 2]! + pcm[sample * 2 + 1]!) * 0.5;
              const tap: number = offset - firstOffset;
              const weighted: number = mono * window[tap]!;
              real += weighted * cosine[tap]!;
              imaginary -= weighted * sine[tap]!;
            }
          }
          level = AutoMovieEngineMath.clamp(
            (20 * Math.log10(Math.hypot(real, imaginary) / 128 + 1e-7) + 100) /
              100,
            0,
            1,
          );
          levels.set(bin, level);
        }
        const red: number = Math.round(255 * level * level);
        const green: number = Math.round(255 * Math.sqrt(level));
        const blue: number = Math.round(180 * (1 - level) + 50 * level);
        setPixel(rgba, width, x, y, red, green, blue);
      }
    }
    return { width, height, rgba };
  }

  /** Produces a waveform raster from mono or stereo production PCM. */
  export function soundWaveform(
    pcm: Float32Array<ArrayBufferLike>,
    width: number = AutoMovieEngineProductionSoundEvidenceRasters.waveform.width,
    height: number = AutoMovieEngineProductionSoundEvidenceRasters.waveform
      .height,
  ): IAutoMovieProductionSoundRaster {
    assertRasterInput(pcm, width, height, "waveform");
    const rgba: Uint8Array<ArrayBufferLike> = rasterBackground(width, height);
    const frames: number = pcm.length / 2;
    const middle: number = Math.floor(height / 2);
    for (let x: number = 0; x < width; ++x) {
      const from: number = Math.floor((frames * x) / width);
      const to: number = Math.max(
        from + 1,
        Math.floor((frames * (x + 1)) / width),
      );
      let amplitude: number = 0;
      for (let sample: number = from; sample < Math.min(to, frames); ++sample)
        amplitude = Math.max(
          amplitude,
          Math.abs(pcm[sample * 2]!),
          Math.abs(pcm[sample * 2 + 1]!),
        );
      const radius: number = Math.round(
        amplitude * Math.max(0, height / 2 - 2),
      );
      for (
        let y: number = Math.max(0, middle - radius);
        y <= Math.min(height - 1, middle + radius);
        ++y
      )
        setPixel(rgba, width, x, y, 75, 222, 190);
    }
    return { width, height, rgba };
  }

  /** Converts an admitted speech sample count to its exclusive end frame. */
  export function speechEndFrame(
    clock: IFrameClock,
    startFrame: number,
    samples: number,
  ): number {
    if (samples <= 0)
      throw new Error(
        `A speech span needs a positive whole sample count, but the line has ${samples} samples.`,
      );
    const frameRate: IAutoMovieProductionFrameRate =
      AutoMovieEngineProduction.resolveProductionFrameRate(clock);
    function tick(frame: number): number {
      return AutoMovieEngineProduction.productionFrameBoundaryToGridTick({
        frame,
        frameRate,
        ticksPerSecond: clock.sampleRate,
        rounding: "nearest",
      });
    }
    const target: number = tick(startFrame) + samples;

    // The closed-form estimate floor(target · n / (d · rate)) lies within one
    // frame of the answer, because nearest rounding moves a boundary by at most
    // half a tick; the two loops settle that frame and each runs at most twice.
    let frame: number = Math.max(
      startFrame + 1,
      Math.floor(
        (target * frameRate.numerator) /
          (frameRate.denominator * clock.sampleRate),
      ),
    );
    while (tick(frame) < target) ++frame;
    while (frame - 1 > startFrame && tick(frame - 1) >= target) --frame;
    return frame;
  }

  /** Renders an admitted production sound plan into fresh stereo PCM. */
  export function renderProductionSound(
    props: IAutoMovieRenderProductionSound.IProps,
  ): IAutoMovieRenderedProductionSound {
    // Every cue is placed on the sample clock before any sample is mixed, so a
    // cue that contradicts its own source is refused before the work it would
    // have wasted, and each placement is computed once for the mix that follows.
    const ranges: IRenderProductionSoundCueSampleRanges[] = props.plan.cues.map(
      (cue: IAutoMovieProductionSoundCue): IRenderProductionSoundCueSampleRanges =>
        cueSampleRanges(props.plan, cue),
    );
    for (const asset of new Set(
      props.plan.cues.map(
        (cue: IAutoMovieProductionSoundCue): string => cue.asset,
      ),
    )) {
      const source: Float32Array<ArrayBufferLike> | undefined =
        props.assets?.get(asset);
      if (source !== undefined)
        assertProductionPcm(source, `audio asset "${asset}"`);
    }
    for (const line of new Set(
      props.plan.dialogue.map(
        (line: IAutoMovieProductionDialogueLine): string => line.id,
      ),
    )) {
      const source: Float32Array<ArrayBufferLike> | undefined =
        props.dialogue?.get(line);
      if (source !== undefined)
        assertProductionPcm(source, `dialogue line "${line}"`);
    }
    const targets: Pick<
      IAutoMovieRenderedProductionSound.ILoudness,
      "intent" | "source" | "dialogueLufs" | "ceilingDbtp"
    > = resolveProductionLoudness(props.loudness);
    const sampleFrames: number = frameToSample(
      props.plan,
      props.plan.totalFrames,
    );
    function sampleAtFrame(frame: number): number {
      return frameToSample(props.plan, frame);
    }
    const scoreEnvelope: Float32Array | undefined =
      productionScoreDuckingEnvelope(
        props.plan,
        props.dialogue,
        sampleFrames,
        sampleAtFrame,
      );
    const pcm: Float32Array<ArrayBuffer> = new Float32Array(sampleFrames * 2);
    for (const event of props.plan.events) {
      const room: IAutoMovieProductionAcousticResponse | undefined =
        event.acousticResponse;
      if (room === undefined) mixEvent(pcm, props.plan, event);
      else {
        const dry: Float32Array<ArrayBuffer> = new Float32Array(pcm.length);
        mixEvent(dry, props.plan, event);
        const responded: Float32Array<ArrayBufferLike> =
          applyInteriorAcousticResponse({
            samples: dry,
            channels: props.plan.channels,
            sampleRate: props.plan.sampleRate,
            response: room,
          });
        for (let index: number = 0; index < pcm.length; ++index)
          pcm[index] += responded[index]!;
      }
    }
    props.plan.cues.forEach(
      (cue: IAutoMovieProductionSoundCue, index: number): void =>
        mixCue(
          pcm,
          props.plan,
          cue,
          ranges[index]!,
          props.assets?.get(cue.asset),
          cue.bus === "music" ? scoreEnvelope : undefined,
        ),
    );
    mixProductionRoomTone(pcm, props.plan);
    const lines: IAutoMovieRenderedProductionSound.ILoudness["lines"] = [];
    for (const line of props.plan.dialogue) {
      const source: Float32Array<ArrayBufferLike> | undefined =
        props.dialogue?.get(line.id);
      if (source === undefined) continue;
      // The line plays at unit rate from its start tick: its speech span was
      // derived from this very sample count, so a line longer than its span is
      // a plan that disagrees with its own bytes, and fitting it to the span
      // would change its tempo and pitch.
      const start: number = frameToSample(props.plan, line.startFrame);
      const end: number = frameToSample(props.plan, line.endFrame);
      if (source.length > end - start || end > sampleFrames)
        throw new Error(
          `Production sound dialogue line "${line.id}" has ${source.length} samples, but its speech span from frame ${line.startFrame} to ${line.endFrame} holds ${Math.max(0, end - start)} samples inside the ${sampleFrames}-sample film.`,
        );

      // Each line is levelled as it is placed, so a line's level follows its
      // measured loudness rather than whatever level its generator wrote.
      const length: number = source.length;
      function fade(index: number): number {
        return edgeEnvelope(index, length, 240);
      }
      const levelled: IRenderProductionSoundLevelled =
        levelProductionDialogueLine({
          id: line.id,
          samples: source,
          fade,
          targetLufs: targets.dialogueLufs,
        });
      lines.push({ id: line.id, ...levelled });
      const gain: number = 10 ** (levelled.gainDb / 20);
      for (let index: number = 0; index < source.length; ++index) {
        const value: number = source[index]! * fade(index) * gain;
        accumulate(pcm, (start + index) * 2, value);
        accumulate(pcm, (start + index) * 2 + 1, value);
      }
    }
    assertProductionPcm(pcm, "generated production mix");
    assertMixWithinFloat32(pcm);
    return {
      pcm,
      analysis: analyzeProductionSound(props.plan, pcm, sampleAtFrame),
      loudness: { ...targets, lines },
    };
  }

  /** Samples one actor's dialogue expression at an arbitrary film second. */
  export function sampleDialogueExpression(
    props: IAutoMovieSampleDialogueExpression.IProps,
  ): IAutoMovieDialogueExpressionLayers {
    return {
      authored: props.authored,
      mouth: { visemes: sampleDialogueVisemeWeights(props) },
    };
  }

  /** Samples one actor's dialogue mouth at an arbitrary film second. */
  export function sampleDialogueMouth(
    props: IAutoMovieSampleDialogueMouth.IProps,
  ): IAutoMovieDialogueMouth {
    const { fps }: IAutoMovieDialogueMouthTrack = props.track;
    const frame: number = props.seconds * fps;

    // A frame within the tolerance of a boundary counts as that boundary, so
    // `f / fps × fps` that lands a hair below `f` still selects frame `f`.
    const whole: number = Math.floor(frame + FRAME_TOLERANCE);
    let speaking: IAutoMovieDialogueMouthTrack.ILine | null = null;
    for (const line of props.track.lines)
      if (
        line.actor === props.actor &&
        whole >= line.startFrame &&
        whole < line.endFrame &&
        (speaking === null || line.startFrame >= speaking.startFrame)
      )
        speaking = line;
    if (speaking === null) return { jaw: 0, visemes: { sil: 1 } };

    const jaw: number = speaking.jaw[whole - speaking.startFrame] ?? 0;
    if (speaking.ranges !== null)
      return {
        jaw,
        visemes: sampleDialogueVisemeWeights({
          timeline: {
            line: speaking.line,
            actor: speaking.actor,
            ranges: speaking.ranges,
          },
          frame,
          fps,
        }),
      };
    const open: number = Math.min(
      1,
      Math.max(0, jaw / AUTOMOVIE_DIALOGUE_ENVELOPE_JAW.maximumOpeningMm),
    );
    return {
      jaw,
      visemes: open === 0 ? { sil: 1 } : { aa: open, sil: 1 - open },
    };
  }

  /** Samples the viseme weights active at an arbitrary film second. */
  export function sampleDialogueVisemeWeights(
    props: IVisemeFrame,
  ): IAutoMovieHumanVisemeWeights {
    if (props.fps <= 0)
      throw new Error("dialogue viseme frame and rate must be positive");
    const { ranges }: typeof props.timeline = props.timeline;

    // Time constants in frames, so distances in frames divide them directly.
    function tau(viseme: AutoMovieViseme): number {
      return (
        (AUTOMOVIE_COARTICULATION.timeConstantSeconds[viseme] ??
          AUTOMOVIE_COARTICULATION.defaultTimeConstantSeconds) * props.fps
      );
    }
    function magnitude(viseme: AutoMovieViseme): number {
      return (
        AUTOMOVIE_COARTICULATION.magnitude[viseme] ??
        AUTOMOVIE_COARTICULATION.defaultMagnitude
      );
    }
    const dominance: Map<AutoMovieViseme, number> = new Map();
    function add(viseme: AutoMovieViseme, distance: number): void {
      dominance.set(
        viseme,
        (dominance.get(viseme) ?? 0) +
          magnitude(viseme) * Math.exp(-distance / tau(viseme)),
      );
    }

    const first: IAutoMovieDialogueMouthRange | undefined = ranges[0];
    const last: IAutoMovieDialogueMouthRange | undefined = ranges.at(-1);
    if (first === undefined || last === undefined) return { sil: 1 };
    add("sil", Math.max(0, props.frame - first.startFrame));
    add("sil", Math.max(0, last.endFrame - props.frame));
    for (const range of ranges)
      add(
        range.viseme,
        Math.abs(props.frame - (range.startFrame + range.endFrame) / 2),
      );

    let total: number = 0;
    for (const value of dominance.values()) total += value;
    const weights: IAutoMovieHumanVisemeWeights = {};
    for (const [viseme, value] of dominance) weights[viseme] = value / total;
    return weights;
  }
  /** Create a streaming ITU-R BS.1770-5 meter for mono or stereo PCM. */
  export function createLoudnessMeter(
    channels: 1 | 2,
  ): IAutoMovieLoudnessMeter {
    return new LoudnessMeter(channels);
  }

  /*
   * Fixed internal diffuse-response tier: 20 ms taps, at most 32 and 2 s.
   */
  const TAP_INTERVAL_SECONDS: number = 0.02;

  /*
   * Maximum delayed contributions in this sparse tier; a module scalar, not a
   * retained impulse-response buffer.
   */
  const MAX_TAPS: number = 32;

  /*
   * Tail ceiling in seconds; caller PCM length still controls the main output
   * allocation.
   */
  const MAX_TAIL_SECONDS: number = 2;

  /*
   * Read one fixed analyzer metric key and return null for a sealed metric gap;
   * the analyzer's complete fixed-key population is required.
   */
  function metricValue(
    metrics: IAutoMovieAnalysisMetric[],
    key: string,
  ): number | null {
    return (
      metrics.find(
        (metric: IAutoMovieAnalysisMetric): boolean => metric.key === key,
      )!.value ?? null
    );
  }

  /*
   * Read the corresponding fixed-key gap reason only after the response branch
   * established that metric is unavailable.
   */
  function metricGap(metrics: IAutoMovieAnalysisMetric[], key: string): string {
    return metrics.find(
      (candidate: IAutoMovieAnalysisMetric): boolean => candidate.key === key,
    )!.gap!.reason;
  }

  /*
   * Refuse a nonpositive speed/frame-rate scalar before delay
   * arithmetic; the caller supplies its diagnostic label.
   */
  function assertFinitePositive(value: number, label: string): void {
    if (value <= 0) throw new Error(`${label} must be positive`);
  }

  /*
   * Refuse a negative distance/absorption/coefficient scalar while
   * preserving admitted zero.
   */
  function assertFiniteNonnegative(value: number, label: string): void {
    if (value < 0) throw new Error(`${label} must be non-negative`);
  }

  /*
   * Require a safe whole frame value at or above the caller's bound, without
   * rounding fractional or unsafe input.
   */
  function assertInteger(value: number, label: string, minimum: number): void {
    if (value < minimum)
      throw new Error(`${label} must be an integer at least ${minimum}`);
  }

  /*
   * One audible instant of a shot before it is placed on the film: a sampled
   * contract event or a recorded footfall. Its source mass and contact are
   * derived only once the instant survives the segment's trim.
   */
  interface IAutoMovieSoundOccurrence {
    /*
     * Event-contract id or footfall id, unique within the shot.
     */
    id: string;

    /*
     * Procedural sound family.
     */
    kind: IAutoMovieShotEventContract["kind"];

    /*
     * Shot-local second.
     */
    time: number;

    read: () => IAutoMovieReadSoundOccurrence;
  }

  interface IAutoMovieReadSoundOccurrence {
    /** Where the sound comes from and how much of it there is. */
    mass: IAutoMovieSoundMass;

    /** What struck what, derived from the same current samples as the mass. */
    contact?: () => IAutoMovieProductionSoundEvent.IContact;
  }

  /*
   * One subject's contribution to an event's sound source: where its members are
   * centered, how many there are, and how far they lie from that center.
   *
   * Variance is a modeled mean squared radius in square metres; group values use
   * a uniform-box approximation and combine by the parallel-axis identity.
   */
  interface IAutoMovieSoundMass {
    /*
     * Modeled centre in the shot's world metre frame; temporary subject records
     * may borrow it.
     */
    centroid: IAutoMovieVector3;

    /*
     * Equal-source member count supplied by the compiled subject.
     */
    count: number;

    /*
     * Modeled mean squared radius about centroid, in square metres.
     */
    variance: number;
  }

  /*
   * Where an event's sound comes from, how much of it there is, and how far it is
   * spread: the extended incoherent source its subjects add up to. Each subject
   * is sampled as a source by sampleSoundSubject, which owns a group's own
   * uniform-box radius.
   *
   * ## Combining subjects
   *
   * The model treats each member as one equal, mutually uncorrelated source and
   * combines subject centroids by member count.
   *
   * Given each modeled group variance, the parallel-axis identity combines it:
   *
   *     variance = sum_i n_i * (variance_i + |centroid_i - centroid|^2) / sum_i n_i
   *
   * Throwing when nothing resolves also covers the degenerate group: a subject
   * table that names only empty sets contributes no sources, and no sources is
   * silence, which is a contradiction in an event the contract says is audible.
   */
  function resolveSourceMass(
    compiled: IAutoMovieCompiledShotSource,
    subjects: readonly string[],
    current: readonly (ISoundSubjectSample | undefined)[],
  ): IAutoMovieSoundMass {
    const resolved: ISoundSubjectSample[] = current.filter(
      (source) => source !== undefined,
    );
    const count: number = resolved.reduce(
      (sum: number, mass: IAutoMovieSoundMass): number => sum + mass.count,
      0,
    );
    if (count === 0)
      throw new Error(
        `Sound event in shot "${compiled.shot.id}" has no spatially resolved subject among ${subjects.join(", ")}.`,
      );
    const centroid: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      resolved.reduce(
        (sum: IAutoMovieVector3, mass: IAutoMovieSoundMass): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(
            sum,
            AutoMovieEngineVector3.scale(mass.centroid, mass.count),
          ),
        AutoMovieEngineVector3.create(),
      ),
      1 / count,
    );
    const variance: number =
      resolved.reduce((sum: number, mass: IAutoMovieSoundMass): number => {
        const offset: number = AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(mass.centroid, centroid),
        );
        return sum + mass.count * (mass.variance + offset * offset);
      }, 0) / count;
    return { centroid, count, variance };
  }

  /*
   * Defensively retain the exact selected propagation profile in the plan.
   */
  function clonePropagationProfile(
    profile: IAutoMovieSoundPropagationProfile,
  ): IAutoMovieSoundPropagationProfile {
    return {
      ...profile,
      distanceGain: { ...profile.distanceGain },
      spectral: { ...profile.spectral },
      assumptions: [...profile.assumptions],
    };
  }

  /*
   * Defensively retain the exact selected room-response source in the plan.
   */
  function cloneAcousticProfile(
    profile: IAutoMovieAcousticResponseProfile,
  ): IAutoMovieAcousticResponseProfile {
    return profile.kind === "derived-room-analysis"
      ? { ...profile }
      : {
          ...profile,
          roomMappings: profile.roomMappings.map(
            (mapping: {
              source: string;
              listener: string;
              response: string;
            }): { source: string; listener: string; response: string } => ({
              ...mapping,
            }),
          ),
          ...(profile.provider === undefined
            ? {}
            : { provider: { ...profile.provider } }),
        };
  }

  /*
   * Fold UTF-16 code units through 32bit FNV arithmetic to seed the procedural
   * palette; collisions are allowed and this value does not certify plan or asset
   * identity.
   */
  function soundSeed(value: string): number {
    let hash: number = 0x811c9dc5;
    for (let index: number = 0; index < value.length; ++index) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 0x01000193);
    }
    return hash >>> 0;
  }

  /*
   * The 15 MPEG-4 visemes; a timed viseme a receipt reports is checked against
   * them at runtime.
   */
  const VISEMES: ReadonlySet<AutoMovieViseme> = new Set<AutoMovieViseme>([
    "sil",
    "PP",
    "FF",
    "TH",
    "DD",
    "kk",
    "CH",
    "SS",
    "nn",
    "RR",
    "aa",
    "E",
    "I",
    "O",
    "U",
  ]);

  /*
   * Integrated loudness of an interleaved stereo buffer, or null below the
   * absolute gate.
   */
  function integrated(pcm: Float32Array): number | null {
    const meter: LoudnessMeter = new LoudnessMeter(2, false);
    meter.push(pcm);
    return meter.integratedLufs();
  }

  /*
   * Standardize a series to zero mean and unit variance, or return null for a
   * constant one.
   */
  function standardize(series: ArrayLike<number>): Float64Array | null {
    const length: number = series.length;
    let mean: number = 0;
    for (let index: number = 0; index < length; ++index) {
      mean += series[index]! / length;
    }
    let variance: number = 0;
    for (let index: number = 0; index < length; ++index)
      variance += (series[index]! - mean) ** 2 / length;
    if (variance <= 1e-24) return null;
    const deviation: number = Math.sqrt(variance);
    return Float64Array.from(
      { length },
      (_: unknown, index: number): number => (series[index]! - mean) / deviation,
    );
  }

  interface IMeasureLipSyncLagBest {
    lag: number;
    correlation: number;
  }

  /*
   * Symbols that take no share: whitespace is handled apart; these are the
   * primary and secondary stress marks and the length mark.
   */
  const UNTIMED: ReadonlySet<string> = new Set(["ˈ", "ˌ", "ː"]);

  /*
   * The longest table entry, in code points, so matching can try it first.
   */
  const LONGEST: number = Math.max(
    ...Object.keys(AUTOMOVIE_IPA_VISEMES).map(
      (symbol: string): number => Array.from(symbol).length,
    ),
  );

  /*
   * Split one chunk's IPA string into table symbols, longest match first; refuse
   * a symbol outside the table.
   */
  function tokenize(phonemes: string, chunk: number): string[] {
    const points: string[] = Array.from(phonemes.normalize("NFC"));
    const output: string[] = [];
    for (let at: number = 0; at < points.length; ) {
      const point: string = points[at]!;
      if (/\s/u.test(point) || UNTIMED.has(point)) {
        ++at;
        continue;
      }
      let matched: number = 0;
      for (
        let length: number = Math.min(LONGEST, points.length - at);
        length > 0;
        --length
      )
        if (
          Object.prototype.hasOwnProperty.call(
            AUTOMOVIE_IPA_VISEMES,
            points.slice(at, at + length).join(""),
          )
        ) {
          matched = length;
          break;
        }
      if (matched === 0)
        throw new Error(
          `Phoneme chunk ${chunk} contains "${point}" (U+${point.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}), which has no viseme in the IPA table.`,
        );
      output.push(points.slice(at, at + matched).join(""));
      at += matched;
    }
    return output;
  }

  /*
   * Allocate a fresh opaque dark RGBA canvas; allocation failure propagates
   * before any raster is published.
   */
  function rasterBackground(
    width: number,
    height: number,
  ): Uint8Array<ArrayBufferLike> {
    const rgba: Uint8Array<ArrayBuffer> = new Uint8Array(width * height * 4);
    for (let index: number = 0; index < rgba.length; index += 4) {
      rgba[index] = 8;
      rgba[index + 1] = 15;
      rgba[index + 2] = 28;
      rgba[index + 3] = 255;
    }
    return rgba;
  }

  /*
   * An empty source has nothing to mix or measure.
   */
  function assertProductionPcm(
    samples: Float32Array<ArrayBufferLike>,
    source: string,
  ): void {
    if (samples.length === 0)
      throw new Error(`Production sound ${source} supplied empty PCM.`);
  }

  /*
   * The mix's own accumulation can overflow the Float32 master even from
   * representable sources and gains; refuse that product before the limiter
   * reads an infinite peak as merely loud.
   */
  function assertMixWithinFloat32(pcm: Float32Array<ArrayBufferLike>): void {
    for (let index: number = 0; index < pcm.length; index++)
      if (Math.abs(pcm[index]!) === Infinity)
        throw new Error(
          `Production sound generated production mix overflowed Float32 at index ${index}.`,
        );
  }

  /*
   * Mix the event's procedural voice from emission or declared arrival, skipping
   * segment-trimmed events; per-event pan/filter/density gains feed the same
   * Float32 accumulation order.
   *
   * A contact plays its modal voice (`productionContactVoice`) from its planned
   * quantities: the modes carry their own decay, the voice lasts until it has
   * fallen by 60 dB, and the impact speed scales the whole event, onset impulse
   * included, since an impact's radiated pressure is linear in its speed. Every
   * other kind plays its fixed tone under the shared envelope.
   */
  function mixEvent(
    pcm: Float32Array<ArrayBufferLike>,
    plan: IAutoMovieProductionSoundPlan,
    event: IAutoMovieProductionSoundEvent,
  ): void {
    const durationSeconds: Record<
      Exclude<typeof event.kind, "contact">,
      number
    > = {
      arrival: 0.7,
      break: 0.48,
      reveal: 1.1,
      transition: 0.55,
    };
    const propagation: IMixEventPropagation | undefined = event.propagation;
    if (propagation?.boundary === "trimmed-at-segment") return;
    const start: number = frameToSample(
      plan,
      propagation?.arrivalFrame ?? event.frame,
    );
    let voice: IProductionContactVoice | undefined;
    let seconds: number;
    if (event.kind === "contact") {
      voice = productionContactVoice(event.contact, plan.sampleRate / 2);
      seconds = voice.seconds;
    } else seconds = durationSeconds[event.kind];
    const length: number = Math.round(seconds * plan.sampleRate);
    const level: number = voice?.level ?? 1;
    const left: number = Math.sqrt((1 - event.pan) * 0.5);
    const right: number = Math.sqrt((1 + event.pan) * 0.5);
    const spectralGain: number = propagation?.highFrequencyGain ?? 1;
    let filtered: number = 0;
    const stream: IAutoMovieRandom = noiseStream(event.seed);
    for (
      let index: number = 0;
      index < length && start + index < pcm.length / 2;
      ++index
    ) {
      const t: number = index / plan.sampleRate;
      const noise: number = seededNoise(stream, index);
      let base: number;
      if (voice === undefined) {
        const normalized: number = index / Math.max(1, length - 1);
        base =
          soundEventTone(event.kind, t, normalized, noise) *
          Math.exp(-5 * normalized);
      } else base = sampleProductionContactTone(voice, t, noise);
      const impulse: number = index === 0 ? 1 : 0;
      const dry: number = level * (base * 0.28 + impulse * 0.5);
      filtered += spectralGain * (dry - filtered);
      // Apply the declared equal-source density model before the master limiter,
      // preserving source-relative levels rather than clipping individual masses.
      const value: number =
        filtered *
        (propagation?.distanceGain ?? event.attenuation) *
        event.densityGain;
      accumulate(pcm, (start + index) * 2, value * left);
      accumulate(pcm, (start + index) * 2 + 1, value * right);
    }
  }

  /*
   * Read the admitted source trim at unit sample rate with authored fades, or use
   * the bus stand-in when the asset is absent; no rate reconciliation extends the
   * trim.
   */
  function mixCue(
    pcm: Float32Array<ArrayBufferLike>,
    plan: IAutoMovieProductionSoundPlan,
    cue: IAutoMovieProductionSoundCue,
    range: IRenderProductionSoundCueSampleRanges,
    source: Float32Array<ArrayBufferLike> | undefined,
    scoreEnvelope: Float32Array | undefined,
  ): void {
    if (cue.gain === 0) return;
    const start: number = range.presentation.start;
    const length: number = range.presentation.end - start;
    const fadeIn: number = frameToSample(plan, cue.fadeInFrames);
    const fadeOut: number = frameToSample(plan, cue.fadeOutFrames);
    // Everything constant across the cue, read once. A film-length cue runs this
    // loop tens of millions of times, so a value derived inside it is derived per
    // sample: at half an hour that is the difference between a mix that costs its
    // buffer and one that costs several.
    const played: Float32Array | undefined = source;
    const stream: IAutoMovieRandom = noiseStream(cue.seed);
    for (let index: number = 0; index < length; ++index) {
      const fade: number =
        Math.min(1, fadeIn === 0 ? 1 : index / fadeIn) *
        Math.min(1, fadeOut === 0 ? 1 : (length - index) / fadeOut);
      // The trim is read at unit rate from its own start tick. Its source and
      // presentation intervals carry the same frame count through the same
      // nearest-tick rule, so they agree to within one sample of grid phase; the
      // last presentation sample reads the asset only while the trim and the
      // generation both still reach it, and is silent otherwise. A stretch that
      // reconciled the two by resampling would be a rate change the author never
      // asked for, and a read past the trim would leave the declared source.
      const at: number = range.source.start + index;
      let signal: number;
      if (played !== undefined) {
        signal = at < range.source.end && at < played.length ? played[at]! : 0;
      } else {
        // Derived only where it is used: a cue playing its asset never needs the
        // stand-in, and a film-length cue that computed one anyway would pay for
        // a sound nobody hears.
        const t: number = at / plan.sampleRate;
        signal =
          cue.bus === "music"
            ? Math.sin(2 * Math.PI * 110 * t) * 0.18 +
              Math.sin(2 * Math.PI * 165 * t) * 0.12 +
              Math.sin(2 * Math.PI * 220 * t) * 0.08
            : cue.bus === "ambience"
              ? seededNoise(stream, at) * 0.09 +
                Math.sin(2 * Math.PI * 48 * t) * 0.04
              : cue.bus === "effects"
                ? seededNoise(stream, at) * 0.16
                : Math.sin(2 * Math.PI * 175 * t) * 0.08;
      }
      const scoreGain: number = scoreEnvelope?.[start + index] ?? 1;
      const value: number = signal * cue.gain * fade * scoreGain;
      accumulate(pcm, (start + index) * 2, value);
      accumulate(pcm, (start + index) * 2 + 1, value);
    }
  }

  /*
   * One cue's presentation span and source trim as exclusive sample ranges.
   */
  interface IRenderProductionSoundCueSampleRanges {
    /*
     * Exclusive sample-frame interval on the master presentation clock.
     */
    presentation: IRenderProductionSoundCueSampleRangesPresentation;

    /*
     * Exclusive sample-frame trim on the adopted mono asset's clock.
     */
    source: IRenderProductionSoundCueSampleRangesSource;
  }

  interface IRenderProductionSoundCueSampleRangesPresentation {
    start: number;
    end: number;
  }

  interface IRenderProductionSoundCueSampleRangesSource {
    start: number;
    end: number;
  }

  /*
   * Place one cue on the sample clock, or refuse it by name.
   *
   * `sourceDurationFrames` is the complete asset on the frame clock: the ceiling
   * the trim must fit inside and nothing else. The builder refuses the same
   * contradictions when it lowers the edit, and the mix refuses them again here
   * because the plan is a public input and a cue that reads outside its source or
   * its film has no sample to mix.
   */
  function cueSampleRanges(
    plan: IAutoMovieProductionSoundPlan,
    cue: IAutoMovieProductionSoundCue,
  ): IRenderProductionSoundCueSampleRanges {
    if (
      cue.sourceDurationFrames <= 0 ||
      cue.sourceOffsetFrame < 0 ||
      cue.durationFrames <= 0 ||
      cue.startFrame < 0 ||
      cue.sourceOffsetFrame + cue.durationFrames > cue.sourceDurationFrames ||
      cue.startFrame + cue.durationFrames > plan.totalFrames
    )
      throw new Error(
        `Production sound cue "${cue.id}" must play a positive whole-frame span inside its ${cue.sourceDurationFrames}-frame source and the ${plan.totalFrames}-frame film, but reads ${cue.durationFrames} frames from source frame ${cue.sourceOffsetFrame} at film frame ${cue.startFrame}.`,
      );
    const frameRate: IAutoMovieProductionFrameRate =
      AutoMovieEngineProduction.resolveProductionFrameRate(plan);
    function interval(startFrame: number): ICueSampleRangesIntervalResult {
      return AutoMovieEngineProduction.productionFrameIntervalToGridTicks({
        startFrame,
        endFrame: startFrame + cue.durationFrames,
        frameRate,
        ticksPerSecond: plan.sampleRate,
        rounding: "nearest",
      });
    }
    return {
      presentation: interval(cue.startFrame),
      source: interval(cue.sourceOffsetFrame),
    };
  }

  /*
   * Delegate a frame boundary to the shared rational film-clock nearest-tick rule
   * at the plan's sample rate, including its numeric admission failures.
   */
  function frameToSample(
    plan: IAutoMovieProductionSoundPlan,
    frame: number,
  ): number {
    return AutoMovieEngineProduction.productionFrameBoundaryToGridTick({
      frame,
      frameRate: AutoMovieEngineProduction.resolveProductionFrameRate(plan),
      ticksPerSecond: plan.sampleRate,
      rounding: "nearest",
    });
  }

  /*
   * Return the lesser of unity and the two edge-distance ratios for the fixed
   * positive edge length; the last included sample need not reach exact zero.
   */
  function edgeEnvelope(index: number, length: number, edge: number): number {
    return Math.min(1, index / edge, (length - index) / edge);
  }

  /*
   * The cue seed's pinned counter-based Philox stream (`createRandomImplementation`),
   * prepared once per mixed cue or event; this seed stream is not content
   * identity.
   */
  function noiseStream(seed: number): IAutoMovieRandom {
    return AutoMovieEngineRandom.createRandom(
      AutoMovieEngineRandom.deriveSeed(String(seed), "noise"),
    );
  }

  /*
   * One stateless signed noise sample in (-1, 1): the prepared stream read at the
   * sample index.
   */
  function seededNoise(stream: IAutoMovieRandom, index: number): number {
    return (2 * stream.float(index) - 1) * 0.999999;
  }

  /*
   * Add one value to the Float32 mix, refusing the sum where it leaves the
   * Float32 range: the limiter downstream would otherwise read an infinity.
   */
  function accumulate(
    pcm: Float32Array<ArrayBufferLike>,
    at: number,
    value: number,
  ): void {
    pcm[at] += value;
    if (AutoMovieEngineMath.overflowsBinary64(pcm[at]!))
      throw new Error(
        `Production sound generated production mix overflows the Float32 range at index ${at}.`,
      );
  }

  interface IRenderProductionSoundLevelled {
    measuredLufs: number;
    gainDb: number;
  }

  interface IMixEventPropagation {
    profile: string;
    arrivalFrame: number;
    arrivalTimeSeconds: number;
    distanceGain: number;
    highFrequencyGain: number | null;
    boundary: "inside-segment" | "carried-across-cut" | "trimmed-at-segment";
  }

  interface ICueSampleRangesIntervalResult {
    start: number;
    end: number;
  }

  /*
   * Frames within this distance below a whole frame count as that frame: far
   * above the rounding of `f / fps × fps` in double precision and far below any
   * shutter sample's offset.
   */
  const FRAME_TOLERANCE: number = 1e-6;

  class LoudnessMeter implements IAutoMovieLoudnessMeter {
    readonly #channels: 1 | 2;
    readonly #filter: Float64Array;
    readonly #history: Float64Array | null;
    readonly #cursor: Int32Array;
    readonly #subBlocks: number[] = [];
    #subBlockEnergy: number = 0;
    #subBlockFrames: number = 0;
    #totalEnergy: number = 0;
    #frames: number = 0;
    #channel: number = 0;
    #peak: number = 0;

    public constructor(channels: 1 | 2, trackPeak: boolean = true) {
      if (channels !== 1 && channels !== 2)
        throw new Error(
          `A loudness meter measures 1 or 2 channels, not ${String(channels)}.`,
        );
      this.#channels = channels;
      this.#filter = new Float64Array(channels * 8);
      // A doubled ring keeps every interpolator window contiguous.
      this.#history = trackPeak ? new Float64Array(channels * TAPS * 2) : null;
      this.#cursor = new Int32Array(trackPeak ? channels : 0);
      this.push = this.push.bind(this);
      this.measure = this.measure.bind(this);
    }

    public push(samples: ArrayLike<number>): void {
      const history: Float64Array | null = this.#history;
      for (let index: number = 0; index < samples.length; ++index) {
        const x: number = samples[index]!;
        const weighted: number = weigh(this.#filter, this.#channel, x);
        this.#subBlockEnergy += weighted * weighted;
        this.#totalEnergy += weighted * weighted;
        if (history !== null)
          this.#peak = Math.max(
            this.#peak,
            Math.abs(x),
            advance(history, this.#cursor, this.#channel, x),
          );
        if (++this.#channel < this.#channels) continue;
        this.#channel = 0;
        ++this.#frames;
        if (++this.#subBlockFrames === SUB_BLOCK) {
          this.#subBlocks.push(this.#subBlockEnergy / SUB_BLOCK);
          this.#subBlockEnergy = 0;
          this.#subBlockFrames = 0;
        }
      }
    }

    public measure(): IAutoMovieLoudnessMeter.IMeasurement {
      let truePeak: number = this.#peak;
      if (this.#history !== null) {
        // Measuring a prefix must leave a partial frame and its ring intact.
        const ring: Float64Array = this.#history.slice();
        const at: Int32Array = this.#cursor.slice();
        for (let step: number = 0; step < TAPS / 2; ++step)
          for (let c: number = 0; c < this.#channels; ++c)
            truePeak = Math.max(truePeak, advance(ring, at, c, 0));
      }
      return {
        integratedLufs: this.integratedLufs(),
        truePeakDbtp: peakDecibels(truePeak),
        sampleFrames: this.#frames,
      };
    }

    public integratedLufs(): number | null {
      const blocks: number[] = [];
      if (this.#frames < SUB_BLOCK * 4) {
        if (this.#frames > 0) blocks.push(this.#totalEnergy / this.#frames);
      } else
        for (let index: number = 0; index + 4 <= this.#subBlocks.length; ++index)
          blocks.push(
            (this.#subBlocks[index]! +
              this.#subBlocks[index + 1]! +
              this.#subBlocks[index + 2]! +
              this.#subBlocks[index + 3]!) /
              4,
          );
      return gatedLoudness(blocks);
    }
  }

  /* Convert a linear true peak to dBTP, with no reading for digital silence. */
  function peakDecibels(peak: number): number | null {
    return peak === 0 ? null : 20 * Math.log10(peak);
  }

  function advance(
    ring: Float64Array,
    at: Int32Array,
    channel: number,
    sample: number,
  ): number {
    const base: number = channel * TAPS * 2;
    const write: number = at[channel]!;
    ring[base + write] = sample;
    ring[base + write + TAPS] = sample;
    at[channel] = (write + 1) % TAPS;
    return truePeakBetween(ring, base + at[channel]!, 1);
  }

  /*
   * Interpolator taps per phase; twelve on each side of the interpolated
   * interval.
   */
  const TAPS: number = AUTOMOVIE_TRUE_PEAK_PHASES[0]!.length;

  /*
   * 100 ms at 48 kHz: one quarter of a gating block and its hop.
   */
  const SUB_BLOCK: number = 4800;

  /*
   * BS.1770-5 Table 1: the high-shelf pre-filter at 48 kHz, numerator.
   */
  const STAGE1_B: readonly [number, number, number] = [
    1.53512485958697, -2.69169618940638, 1.19839281085285,
  ];

  /*
   * BS.1770-5 Table 1: the high-shelf pre-filter at 48 kHz, denominator.
   */
  const STAGE1_A: readonly [number, number, number] = [
    1, -1.69065929318241, 0.73248077421585,
  ];

  /*
   * BS.1770-5 Table 2: the RLB high-pass at 48 kHz, denominator; its numerator is
   * 1, −2, 1.
   */
  const STAGE2_A: readonly [number, number, number] = [
    1, -1.99004745483398, 0.99007225036621,
  ];

  /*
   * Run one sample of one channel through both K-weighting stages, in direct form
   * I, updating that channel's state.
   */
  function weigh(filter: Float64Array, channel: number, x: number): number {
    const s: number = channel * 8;
    const y1: number =
      STAGE1_B[0] * x +
      STAGE1_B[1] * filter[s]! +
      STAGE1_B[2] * filter[s + 1]! -
      STAGE1_A[1] * filter[s + 2]! -
      STAGE1_A[2] * filter[s + 3]!;
    filter[s + 1] = filter[s]!;
    filter[s] = x;
    filter[s + 3] = filter[s + 2]!;
    filter[s + 2] = y1;
    const y2: number =
      y1 -
      2 * filter[s + 4]! +
      filter[s + 5]! -
      STAGE2_A[1] * filter[s + 6]! -
      STAGE2_A[2] * filter[s + 7]!;
    filter[s + 5] = filter[s + 4]!;
    filter[s + 4] = y1;
    filter[s + 7] = filter[s + 6]!;
    filter[s + 6] = y2;
    return y2;
  }

  /*
   * BS.1770-5 gating: absolute at −70 LUFS, then relative 10 LU below the
   * loudness of the blocks that passed; null when none passes.
   */
  function gatedLoudness(blocks: readonly number[]): number | null {
    function loudness(energy: number): number {
      return energy <= 0 ? -Infinity : -0.691 + 10 * Math.log10(energy);
    }
    function mean(energies: readonly number[]): number {
      return (
        energies.reduce(
          (sum: number, energy: number): number => sum + energy,
          0,
        ) / energies.length
      );
    }
    const absolute: number[] = blocks.filter(
      (energy: number): boolean => loudness(energy) >= -70,
    );
    if (absolute.length === 0) return null;
    const relative: number = loudness(mean(absolute)) - 10;
    return loudness(
      mean(
        absolute.filter(
          (energy: number): boolean => loudness(energy) >= relative,
        ),
      ),
    );
  }
}
