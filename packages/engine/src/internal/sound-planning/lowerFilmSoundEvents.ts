import type {
  IAutoMovieComputeModelRestExtent,
  IAutoMovieLowerFilmSoundEvents,
  IAutoMovieMixFilmSound,
  IAutoMovieModel,
  IAutoMoviePlaybackEntry,
  IAutoMovieProductionSoundEvent,
  IAutoMovieSoundPropagationProfile,
} from "@automovie/interface";

import { modelRestExtent } from "../model-rest-geometry/modelRestExtent";
import { deriveSoundPropagation } from "../sound-propagation/deriveSoundPropagation";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { IEntryFrameSpan } from "./IEntryFrameSpan";
import type { IShotSoundSource } from "./IShotSoundSource";
import type { ISoundOccurrence } from "./ISoundOccurrence";
import type { ISoundOccurrenceSample } from "./ISoundOccurrenceSample";
import { clonePropagationProfile } from "./clonePropagationProfile";
import { entryFrameSpan } from "./entryFrameSpan";
import { prepareShotSoundSource } from "./prepareShotSoundSource";
import { sampleSoundOccurrence } from "./sampleSoundOccurrence";
import { soundSeed } from "./soundSeed";

/**
 * Lower the sound events a film's played shots realize onto its frame grid.
 *
 * Each shot is prepared once and each occurrence sampled once, at its
 * shot-local second; every entry that plays the occurrence's frame places a
 * copy. An entry plays shot second `t` at output second
 * `start + (t - offset) / playbackRate`, and the event sounds on the frame
 * nearest it, so an occurrence whose frame lies outside the entry's frames is
 * omitted. Events are ordered by frame, then by id in code units.
 *
 * @throws When the clock is malformed, an entry plays an undeclared shot, or
 *   a shot's preparation or sampling refuses.
 */
export function lowerFilmSoundEvents(
  props: IAutoMovieLowerFilmSoundEvents.IProps,
): IAutoMovieMixFilmSound.IEvents {
  if (props.fps <= 0)
    throw new Error(
      `Film "${props.film}" sound lowering needs a positive fps, but was ${props.fps}.`,
    );
  if (!Number.isSafeInteger(props.totalFrames) || props.totalFrames < 0)
    throw new Error(
      `Film "${props.film}" sound lowering needs a whole frame count in the safe integer range, but was ${props.totalFrames}.`,
    );
  const profile: IAutoMovieSoundPropagationProfile | undefined =
    props.propagationProfile;
  const modelSizes: Map<IAutoMovieModel, number | null> = new Map();
  function modelSize(model: IAutoMovieModel): number | null {
    const known: number | null | undefined = modelSizes.get(model);
    if (known !== undefined) return known;
    const extent: IAutoMovieComputeModelRestExtent.IResult =
      modelRestExtent(model);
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

  // Each placement owns its records, so no two events share a vector.
  function place(
    shot: string,
    occurrence: ISoundOccurrence,
    sample: ISoundOccurrenceSample,
    span: IEntryFrameSpan,
    frame: number,
  ): IAutoMovieProductionSoundEvent {
    const contact: IAutoMovieProductionSoundEvent.IContact | undefined =
      sample.contact;
    return {
      id: `${span.entry.entry}:${shot}:${occurrence.id}`,
      shot,
      event: occurrence.id,
      kind: occurrence.kind,
      frame,
      timeSeconds: frame / props.fps,
      emitter: { ...sample.emitter },
      listener: { ...sample.listener },
      distanceMeters: sample.distanceMeters,
      memberCount: sample.memberCount,
      spreadRadiusMeters: sample.spreadRadiusMeters,
      densityGain: sample.densityGain,
      pan: sample.pan,
      attenuation: sample.attenuation,
      ...(profile === undefined
        ? {}
        : {
            propagation: deriveSoundPropagation({
              distanceMeters: sample.rmsDistanceMeters,
              emissionFrame: frame,
              segmentEndFrame: span.end,
              fps: props.fps,
              totalFrames: props.totalFrames,
              profile,
            }),
          }),
      ...(contact === undefined
        ? {}
        : {
            contact: {
              ...contact,
              participants: contact.participants.map(
                (
                  participant: IAutoMovieProductionSoundEvent.IContactParticipant,
                ): IAutoMovieProductionSoundEvent.IContactParticipant => ({
                  ...participant,
                }),
              ),
            },
          }),
      seed: soundSeed(
        `${props.film}|${span.entry.entry}|${shot}|${occurrence.id}|${frame}`,
      ),
    };
  }

  // Every entry of a shot, in film order, so one preparation serves them all.
  const played: Map<string, IEntryFrameSpan[]> = new Map();
  for (const entry of props.entries) {
    const span: IEntryFrameSpan = entryFrameSpan(
      entry,
      props.fps,
      props.totalFrames,
    );
    const spans: IEntryFrameSpan[] | undefined = played.get(entry.shot);
    if (spans === undefined) played.set(entry.shot, [span]);
    else spans.push(span);
  }

  const events: IAutoMovieProductionSoundEvent[] = [];
  for (const [shot, spans] of played) {
    const declared: IAutoMovieLowerFilmSoundEvents.IShot | undefined =
      props.shots.get(shot);
    if (declared === undefined)
      throw new Error(
        `Film "${props.film}" plays shot "${shot}", which its sound lowering does not declare.`,
      );
    const source: IShotSoundSource = prepareShotSoundSource(
      shot,
      declared,
      modelSize,
    );
    for (const occurrence of source.occurrences) {
      let sample: ISoundOccurrenceSample | undefined;
      for (const span of spans) {
        const entry: IAutoMoviePlaybackEntry = span.entry;
        const frame: number = Math.round(
          (entry.start +
            (occurrence.time - entry.offset) / (entry.playbackRate ?? 1)) *
            props.fps,
        );
        if (frame < span.first || frame >= span.end) continue;
        sample ??= sampleSoundOccurrence(occurrence, source.listenerAt);
        events.push(place(shot, occurrence, sample, span, frame));
      }
    }
  }
  events.sort(
    (
      left: IAutoMovieProductionSoundEvent,
      right: IAutoMovieProductionSoundEvent,
    ): number => left.frame - right.frame || compareCodeUnits(left.id, right.id),
  );
  return {
    events,
    ...(profile === undefined
      ? {}
      : { propagationProfile: clonePropagationProfile(profile) }),
  };
}
