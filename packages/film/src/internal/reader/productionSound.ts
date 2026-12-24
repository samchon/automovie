import {
  AutoMovieGeometryCounterRandomOperations,
  AutoMovieGeometryText,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieConstraintError,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionSoundEvent,
  IAutoMovieSoundPropagationProfile,
} from "@automovie/interface";

import type { IEdit } from "../edit-clock/IEdit";
import type { IRatio } from "../edit-clock/IRatio";
import type { ISpan } from "../edit-clock/ISpan";
import { displayTime } from "../edit-clock/displayTime";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { frameIndex } from "../edit-clock/frameIndex";
import { frameTime } from "../edit-clock/frameTime";
import { outputTime } from "../edit-clock/outputTime";
import { subtractTime } from "../edit-clock/subtractTime";
import { clonePropagationProfile } from "../sound-planning/clonePropagationProfile";
import { prepareSoundPropagation } from "../sound-propagation/prepareSoundPropagation";
import { soundPropagationProfileFindings } from "../sound-propagation/soundPropagationProfileFindings";
import type { IShotReader } from "./IShotReader";
import type { ProductionReader } from "./ProductionReader";
import { isDeclaredEvent } from "./isDeclaredEvent";
import { occurrenceSound } from "./occurrenceSound";
import { undeclaredTouches } from "./undeclaredTouches";

export function productionSound(
  production: ProductionReader,
): IAutoMovieMixFilmSound.IEventPreparation {
  const edit: IEdit = production.bound.edit;
  const events: IAutoMovieProductionSoundEvent[] = [];
  const errors: IAutoMovieConstraintError[] = [];
  const warnings: IAutoMovieConstraintError[] = [];
  const source = production.bound.sequence.propagationProfile;
  const profile: IAutoMovieSoundPropagationProfile | undefined = source &&
    clonePropagationProfile(source);
  const failures: readonly IAutoMovieConstraintError[] = profile
    ? soundPropagationProfileFindings(profile)
    : [];
  for (const finding of failures)
    errors.push({ ...finding, path: finding.path.replace("$input.profile", "$input.propagationProfile") });
  const fps: number = edit.display.rate.numerator /
    edit.display.rate.denominator;
  const played: Map<string, IAutoMovieCompilerFilm.IEvent[]> = new Map();
  for (const event of production.events) {
    const list: IAutoMovieCompilerFilm.IEvent[] | undefined = played.get(
      event.entryId,
    );
    if (list) list.push(event);
    else played.set(event.entryId, [event]);
  }
  const touches: Set<IAutoMovieCompilerFilm.IEvent> = new Set();
  for (const [entryId, list] of played) {
    const play: IShotReader | undefined = production.plays.get(entryId);
    if (play?.staged)
      for (const event of undeclaredTouches(play, list)) touches.add(event);
  }
  function sounds(event: IAutoMovieCompilerFilm.IEvent): boolean {
    return !!event.footfall || isDeclaredEvent(event) || touches.has(event);
  }
  const counts: Map<string, Map<string, number>> = new Map();
  for (const event of production.events) {
    if (event.frame === null || !sounds(event)) continue;
    let byEvent: Map<string, number> | undefined = counts.get(event.entryId);
    if (byEvent === undefined) {
      byEvent = new Map();
      counts.set(event.entryId, byEvent);
    }
    byEvent.set(event.id, (byEvent.get(event.id) ?? 0) + 1);
  }
  const ordinals: Map<string, Map<number, Map<string, Map<string, number>>>> = new Map();
  for (const event of production.events) {
    if (event.frame === null || failures.length || !sounds(event)) continue;
    const { shotId: shot, id } = event;
    const entry: number = production.entryIndex(event.entryId)!;
    const span: ISpan = edit.spans[entry]!;
    if (!heardAt(edit, span, event.frame)) continue;
    const path: string = `$input.entries[${span.index}].events[${JSON.stringify(id)}]`;
    const result: ReturnType<typeof occurrenceSound> = occurrenceSound(
      production.plays.get(event.entryId)!,
      event,
      path,
    );
    for (const finding of result.warnings ?? [])
      warnings.push({ ...finding, location: { ...finding.location, filmTime: event.filmSecond } });
    if (!result.success) {
      for (const error of result.errors)
        errors.push({ ...error, location: { ...error.location, filmTime: event.filmSecond } });
      continue;
    }
    if (!result.value) continue;
    const { rmsDistanceMeters, filmSecond, ...sample } = result.value;
    // A declared contact sounds when its bodies meet, wherever in its window that is.
    const frame: number | null = filmSecond === event.filmSecond
      ? event.frame
      : frameIndex(
          outputTime(span, subtractTime(exactSeconds(filmSecond), span.origin)),
          edit.display.rate,
          "nearest",
        );
    const t: IRatio | null = frame === null ? null : heardAt(edit, span, frame);
    if (frame === null || !t) continue;
    let propagation: IAutoMovieProductionSoundEvent["propagation"];
    if (profile) {
      let end: number = Math.min(
        edit.count,
        frameIndex(span.activeEnd, edit.display.rate, "ceiling") ?? edit.count,
      );
      const boundary: IRatio | undefined = edit.boundaries.get(end - 1);
      if (boundary && subtractTime(boundary, span.activeEnd).n === 0n) --end;
      const arrival: ReturnType<typeof prepareSoundPropagation> = prepareSoundPropagation(
        {
          distanceMeters: rmsDistanceMeters,
          referenceMeters: sample.sound?.referenceMeters,
          emissionFrame: frame,
          segmentEndFrame: end,
          fps,
          totalFrames: edit.count,
          profile,
        },
        failures,
      );
      if (!arrival.success) {
        for (const error of arrival.errors)
          errors.push({ ...error, path, location: { filmTime: event.filmSecond, point: sample.emitter } });
        continue;
      }
      propagation = arrival.value;
    }
    let soundId: string = `${entry}:${shot}:${id}`;
    let seedKey: string = `${production.sequenceId}|${entry}|${shot}|${id}|${frame}`;
    if ((counts.get(event.entryId)?.get(id) ?? 0) > 1) {
      const origin: string = event.footfall
        ? "footfall"
        : event.staged
          ? "touch"
          : "event";
      let byEntry: Map<number, Map<string, Map<string, number>>> | undefined = ordinals.get(
        origin,
      );
      if (byEntry === undefined) {
        byEntry = new Map();
        ordinals.set(origin, byEntry);
      }
      let byShot: Map<string, Map<string, number>> | undefined = byEntry.get(
        entry,
      );
      if (byShot === undefined) {
        byShot = new Map();
        byEntry.set(entry, byShot);
      }
      let byId: Map<string, number> | undefined = byShot.get(shot);
      if (byId === undefined) {
        byId = new Map();
        byShot.set(shot, byId);
      }
      const ordinal: number = byId.get(id) ?? 0;
      byId.set(id, ordinal + 1);
      // Generated ids start with a bracket, outside the numeric entry namespace.
      soundId = JSON.stringify([origin, entry, shot, id, ordinal]);
      seedKey = JSON.stringify([production.sequenceId, soundId, frame]);
    }
    events.push({
      ...sample,
      id: soundId,
      event: id,
      shot,
      frame,
      timeSeconds: displayTime(t),
      ...(propagation ? { propagation } : {}),
      seed: AutoMovieGeometryCounterRandomOperations.hashFnv1a32(seedKey),
    });
  }
  events.sort(
    (a, b): number => a.frame - b.frame || AutoMovieGeometryText.compareCodeUnits(a.id, b.id),
  );
  const value: IAutoMovieMixFilmSound.IEvents = {
    events,
    ...(profile && !failures.length ? { propagationProfile: profile } : {}),
  };
  const advice = warnings.length ? { warnings } : {};
  return errors.length
    ? { success: false, value: events.length ? value : null, errors, ...advice }
    : { success: true, value, ...advice };
}

/** The time of a frame, or null when the frame lies outside the visible part of the play. */
function heardAt(edit: IEdit, span: ISpan, frame: number): IRatio | null {
  const time: IRatio = edit.boundaries.get(frame) ??
    frameTime(frame, edit.display.rate);
  return subtractTime(time, span.activeStart).n < 0n || subtractTime(time, span.activeEnd).n >= 0n
    ? null
    : time;
}
