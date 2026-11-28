import {
  IAutoMovieAcousticResponseProfile,
  IAutoMovieCamera,
  IAutoMovieCompiledShotSource,
  type IAutoMovieComputeModelRestExtent,
  type IAutoMovieDeriveProductionSoundPlan,
  IAutoMovieFilmTimeline,
  IAutoMovieFilmTimelineSegment,
  type IAutoMovieFootfall,
  type IAutoMovieModel,
  type IAutoMoviePreparedSpace,
  type IAutoMovieProductionDialogueLine,
  IAutoMovieProductionSoundCue,
  IAutoMovieProductionSoundEvent,
  IAutoMovieProductionSoundPlan,
  type IAutoMovieResolvedCamera,
  type IAutoMovieSampledChannel,
  IAutoMovieShotContract,
  IAutoMovieShotEventContract,
  IAutoMovieSoundPropagationProfile,
  IAutoMovieVector3,
} from "@automovie/interface";

import { resolveCameraAt } from "../../film/internal/resolveCameraAt";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { sampleClipSequence } from "../../resolve/internal/sampleClipSequence";
import { prepareSpace } from "../../space/internal/prepareSpace";
import { AutoMovieEngineText } from "../../text/AutoMovieEngineText";
import { assertProductionScoreDucking } from "./assertProductionScoreDucking";
import { deriveProductionSoundContact } from "./deriveProductionSoundContact";
import { deriveProductionSoundFootfall } from "./deriveProductionSoundFootfall";
import { deriveSoundPropagation } from "./deriveSoundPropagation";
import { productionCaptionDialogueLine } from "./productionCaptionDialogueLine";
import { resolveProductionSoundEventCues } from "./resolveProductionSoundEventCues";
import { sampleSoundSubject } from "./sampleSoundSubject";

/*
 * Lower semantic shot events, the shots' recorded footfalls and authored
 * cues/dialogue onto one finished-film sound clock.
 */
export function deriveProductionSoundPlan(
  props: IAutoMovieDeriveProductionSoundPlan.IProps,
): IAutoMovieProductionSoundPlan {
  const scoreDucking: IAutoMovieProductionSoundPlan["scoreDucking"] =
    props.scoreDucking;
  assertProductionScoreDucking(scoreDucking);
  const events: IAutoMovieProductionSoundPlan["events"] = [];
  const extents: Map<
    IAutoMovieModel,
    IAutoMovieComputeModelRestExtent.IResult
  > = new Map();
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
        const listener: IAutoMovieResolvedCamera = resolveCameraAt(
          view.transform,
          motion,
          view.id,
          occurrence.time,
        );
        const mass: IAutoMovieSoundMass = occurrence.mass();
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
          occurrence.contact?.();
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
          pan: clamp(local.x / Math.max(rmsDistanceMeters, 1e-9), -1, 1),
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
        lower({
          id: event.id,
          kind: event.kind,
          time: sample.time,
          mass: (): IAutoMovieSoundMass =>
            resolveSourceMass(compiled, event.subjects, sample.time),
          ...(event.kind === "contact"
            ? {
                contact: (): IAutoMovieProductionSoundEvent.IContact =>
                  deriveProductionSoundContact(
                    compiled,
                    event,
                    sample.time,
                    extents,
                  ),
              }
            : {}),
        });
      }

      const footfalls: readonly IAutoMovieFootfall[] =
        compiled.shot.footfalls ?? [];
      // One prepared space serves every footfall of the shot.
      const space: IAutoMovieCompiledShotSource["scene"]["space"] =
        compiled.scene.space;
      const prepared: IAutoMoviePreparedSpace | null =
        footfalls.length === 0 || space === undefined || space === null
          ? null
          : prepareSpace(space);
      for (const footfall of footfalls)
        lower({
          id: footfall.id,
          kind: "contact",
          time: footfall.time,
          mass: (): IAutoMovieSoundMass => ({
            centroid: footfall.point,
            count: 1,
            variance: 0,
          }),
          contact: (): IAutoMovieProductionSoundEvent.IContact =>
            deriveProductionSoundFootfall(compiled, footfall, prepared),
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

  /*
   * Where the sound comes from and how much of it there is.
   */
  mass: () => IAutoMovieSoundMass;

  /*
   * What struck what, for a contact; absent for other kinds.
   */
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
  time: number,
): IAutoMovieSoundMass {
  const sampled: Map<string, IAutoMovieSampledChannel> = sampleClipSequence(
    compiled.shot.objectMotions,
    time,
  );
  const resolved: IAutoMovieSoundMass[] = subjects.flatMap(
    (subject: string): IAutoMovieSoundMass[] => {
      const source: sampleSoundSubject.ISample | undefined = sampleSoundSubject(
        compiled,
        subject,
        time,
        sampled,
      );
      return source === undefined ? [] : [source];
    },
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
 * Clip the calculated pan to the declared scalar interval; NaN remains NaN for
 * malformed spatial arithmetic rather than being replaced by a plausible
 * direction.
 */
function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}
