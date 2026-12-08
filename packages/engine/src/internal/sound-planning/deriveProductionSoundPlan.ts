import {
  IAutoMovieCamera,
  IAutoMovieCompiledShotSource,
  IAutoMovieFilmTimeline,
  IAutoMovieFilmTimelineSegment,
  IAutoMovieProductionDialogueLine,
  IAutoMovieProductionSoundCue,
  IAutoMovieProductionSoundEvent,
  IAutoMovieProductionSoundPlan,
  IAutoMovieShotContract,
  IAutoMovieShotEventContract,
  IAutoMovieVector3,
  type IAutoMovieDeriveProductionSoundPlan,
  type IAutoMovieFootfall,
  type IAutoMovieModel,
  type IAutoMoviePreparedSpace,
  type IAutoMovieResolvedCamera,
  type IAutoMovieSampledChannel,
} from "@automovie/interface";

import { AutoMovieEngineSpace } from "../../space/AutoMovieEngineSpace";
import { prepareResolveCameraAt } from "../camera-moves/prepareResolveCameraAt";
import { deriveProductionSoundContact } from "../contact-foley/deriveProductionSoundContact";
import { prepareDeriveProductionSoundFootfall } from "../contact-foley/prepareDeriveProductionSoundFootfall";
import { prepareSampleClipSequence } from "../keyframes/clip-playback/prepareSampleClipSequence";
import { modelRestExtent } from "../model-rest-geometry/modelRestExtent";
import { inverse } from "../rotation/quaternion/inverse";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { clamp } from "../scalar-arithmetic/scalarArithmetic/clamp";
import { assertProductionScoreDucking } from "../sound-mixing/assertProductionScoreDucking";
import { productionCaptionDialogueLine } from "../sound-mixing/productionCaptionDialogueLine";
import { resolveProductionSoundEventCues } from "../sound-mixing/resolveProductionSoundEventCues";
import { deriveSoundPropagation } from "../sound-propagation/deriveSoundPropagation";
import { prepareSampleSoundSubject } from "../spatial-sound/prepareSampleSoundSubject";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { length } from "../vectors/vector3/length";
import { subtract } from "../vectors/vector3/subtract";
import type { IReadSoundOccurrence } from "./IReadSoundOccurrence";
import type { ISoundOccurrence } from "./ISoundOccurrence";
import { cloneAcousticProfile } from "./cloneAcousticProfile";
import { clonePropagationProfile } from "./clonePropagationProfile";
import { resolveSourceMass } from "./resolveSourceMass";
import { soundSeed } from "./soundSeed";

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
    const extent = modelRestExtent(model);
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
        prepareResolveCameraAt(
          view.transform,
          motion,
          view.id,
        );
      const objects = prepareSampleClipSequence(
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
      function lower(occurrence: ISoundOccurrence): void {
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
        const { mass, contact: readContact }: IReadSoundOccurrence =
          occurrence.read();
        const emitter: IAutoMovieVector3 = mass.centroid;
        const delta: IAutoMovieVector3 = subtract(
          emitter,
          listener.position,
        );
        const distanceMeters: number = length(delta);
        const local: IAutoMovieVector3 = rotateVector(
          inverse(listener.rotation),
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
        const subjects = event.subjects.map(subjectReader);
        lower({
          id: event.id,
          kind: event.kind,
          time: sample.time,
          read: (): IReadSoundOccurrence => {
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
          read: (): IReadSoundOccurrence => ({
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
      compareCodeUnits(left.id, right.id),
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
