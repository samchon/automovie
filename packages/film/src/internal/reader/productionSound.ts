import { AutoMovieGeometryCounterRandomOperations, AutoMovieGeometryText } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError, IAutoMovieMixFilmSound,
  IAutoMovieProductionSoundEvent, IAutoMovieSoundPropagationProfile,
} from "@automovie/interface";

import type { IEdit } from "../edit-clock/IEdit";
import type { IRatio } from "../edit-clock/IRatio";
import type { ISpan } from "../edit-clock/ISpan";
import { displayTime } from "../edit-clock/displayTime";
import { frameIndex } from "../edit-clock/frameIndex";
import { frameTime } from "../edit-clock/frameTime";
import { subtractTime } from "../edit-clock/subtractTime";
import { prepareSoundPropagation } from "../sound-propagation/prepareSoundPropagation";
import { soundPropagationProfileFindings } from "../sound-propagation/soundPropagationProfileFindings";
import type { ProductionReader } from "./ProductionReader";
import { occurrenceSound } from "./occurrenceSound";

export function productionSound(production: ProductionReader): IAutoMovieMixFilmSound.IEventPreparation {
  const edit: IEdit = production.bound.edit;
  const events: IAutoMovieProductionSoundEvent[] = [];
  const errors: IAutoMovieConstraintError[] = [];
  const source = production.bound.sequence.propagationProfile;
  const profile: IAutoMovieSoundPropagationProfile | undefined = source && structuredClone(source);
  const failures: readonly IAutoMovieConstraintError[] = profile ? soundPropagationProfileFindings(profile) : [];
  for (const finding of failures) errors.push({ ...finding, path: finding.path.replace("$input.profile", "$input.propagationProfile") });
  const indices: Map<string, number> = new Map();
  for (const [i, span] of edit.spans.entries()) indices.set(span.entry.entryId, i);
  const fps: number = edit.display.rate.numerator / edit.display.rate.denominator;
  const counts: Map<string, number> = new Map();
  for (const event of production.events) {
    if (event.action || event.cue || event.interaction || event.frame === null) continue;
    const key: string = JSON.stringify([event.entryId, event.id]);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const ordinals: Map<string, number> = new Map();
  for (const event of production.events) {
    if (event.action || event.cue || event.interaction || event.frame === null || failures.length) continue;
    const { frame, shotId: shot, id } = event;
    const entry: number = indices.get(event.entryId)!;
    const span: ISpan = edit.spans[entry]!;
    const t: IRatio = edit.boundaries.get(frame) ?? frameTime(frame, edit.display.rate);
    if (subtractTime(t, span.activeStart).n < 0n || subtractTime(t, span.activeEnd).n >= 0n) continue;
    const path: string = `$input.entries[${entry}].events[${JSON.stringify(id)}]`;
    const result: ReturnType<typeof occurrenceSound> = occurrenceSound(production.plays.get(event.entryId)!, event, path);
    if (!result.success) {
      for (const error of result.errors) errors.push({ ...error, location: { ...error.location, filmTime: event.filmSecond } });
      continue;
    }
    const { rmsDistanceMeters, ...sample } = result.value;
    let propagation: IAutoMovieProductionSoundEvent["propagation"];
    if (profile) {
      let end: number = Math.min(edit.count, frameIndex(span.activeEnd, edit.display.rate, "ceiling") ?? edit.count);
      const boundary: IRatio | undefined = edit.boundaries.get(end - 1);
      if (boundary && subtractTime(boundary, span.activeEnd).n === 0n) --end;
      const arrival: ReturnType<typeof prepareSoundPropagation> = prepareSoundPropagation({
        distanceMeters: rmsDistanceMeters, emissionFrame: frame, segmentEndFrame: end,
        fps, totalFrames: edit.count, profile,
      }, failures);
      if (!arrival.success) {
        for (const error of arrival.errors) errors.push({ ...error, path, location: { filmTime: event.filmSecond, point: sample.emitter } });
        continue;
      }
      propagation = arrival.value;
    }
    const key: string = JSON.stringify([event.entryId, id]);
    let soundId: string = `${entry}:${shot}:${id}`;
    let seedKey: string = `${production.sequenceId}|${entry}|${shot}|${id}|${frame}`;
    if (counts.get(key)! > 1) {
      const origin: string = event.footfall ? "footfall" : "event";
      const group: string = JSON.stringify([origin, entry, shot, id]);
      const ordinal: number = ordinals.get(group) ?? 0;
      ordinals.set(group, ordinal + 1);
      // Generated ids start with a bracket, outside the numeric entry namespace.
      soundId = JSON.stringify([origin, entry, shot, id, ordinal]);
      seedKey = JSON.stringify([production.sequenceId, soundId, frame]);
    }
    events.push({ ...sample, id: soundId, event: id, shot, frame, timeSeconds: displayTime(t),
      ...(propagation ? { propagation } : {}),
      seed: AutoMovieGeometryCounterRandomOperations.hashFnv1a32(seedKey),
    });
  }
  events.sort((a, b): number => a.frame - b.frame || AutoMovieGeometryText.compareCodeUnits(a.id, b.id));
  const value: IAutoMovieMixFilmSound.IEvents = { events,
    ...(profile && !failures.length ? { propagationProfile: profile } : {}) };
  return errors.length ? { success: false, value: events.length ? value : null, errors } : { success: true, value };
}
