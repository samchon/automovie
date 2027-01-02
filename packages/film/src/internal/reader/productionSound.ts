import {
  AutoMovieGeometryCounterRandomOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryText,
} from "@automovie/geometry";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerFilm,
  IAutoMovieConstraintError,
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieMixFilmSound,
  IAutoMovieProductionAcousticResponse,
  IAutoMovieProductionSoundEvent,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieSoundPropagationProfile,
  IAutoMovieStagedEvent,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
  IAutoMovieWorkObserver,
} from "@automovie/interface";
import { AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";

import type { ContactEdges } from "../contact-foley/ContactEdges";

import type { IEdit } from "../edit-clock/IEdit";
import type { IRatio } from "../edit-clock/IRatio";
import type { ISpan } from "../edit-clock/ISpan";
import { displayTime } from "../edit-clock/displayTime";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { frameIndex } from "../edit-clock/frameIndex";
import { orderTime } from "../edit-clock/orderTime";
import { outputTime } from "../edit-clock/outputTime";
import { subtractTime } from "../edit-clock/subtractTime";
import type { ISoundOccurrenceSample } from "../sound-planning/ISoundOccurrenceSample";
import { clonePropagationProfile } from "../sound-planning/clonePropagationProfile";
import { prepareSoundPropagation } from "../sound-propagation/prepareSoundPropagation";
import { soundPropagationProfileFindings } from "../sound-propagation/soundPropagationProfileFindings";
import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import { preparePlaceAcoustics } from "../sound-rooms/preparePlaceAcoustics";
import { resolveConstructionLossDb } from "../sound-rooms/resolveConstructionLossDb";
import { addressText } from "../staged/addressText";
import { prepareSolidSearch } from "../staged/prepareSolidSearch";
import { slides } from "../staged/slides";
import type { IShotReader } from "./IShotReader";
import type { ProductionReader } from "./ProductionReader";
import { filmInterval } from "./filmInterval";
import { heardAt } from "./heardAt";
import { isDeclaredEvent } from "./isDeclaredEvent";
import { slideOccurrence } from "./slideOccurrence";
import { stagedOccurrence } from "./stagedOccurrence";
import { undeclaredTouches } from "./undeclaredTouches";

/**
 * List every sound that the plays of a film make by themselves: what their shots
 * declare, what touches, and what slides.
 */
export function productionSound(
  production: ProductionReader,
  work?: IAutoMovieWorkObserver,
): IAutoMovieMixFilmSound.IEventPreparation {
  work?.debit("operations");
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
  // The same id may sound at different instants or in different plays.
  // Keep both successful and refused claims with this exact occurrence.
  const claims = new Map<IAutoMovieCompilerFilm.IEvent, IAutoMovieStagedEvent | string>();
  for (const [entryId, list] of played) {
    const play: IShotReader | undefined = production.plays.get(entryId);
    if (play)
      for (const event of undeclaredTouches(play, list, claims)) touches.add(event);
  }
  function sounds(event: IAutoMovieCompilerFilm.IEvent): boolean {
    return isDeclaredEvent(event) || touches.has(event);
  }
  /** What the air leaves of a sound on its way. Null when it cannot be told, which is an error. */
  function propagate(span: ISpan, frame: number, path: string, filmSecond: number,
    { rmsDistanceMeters, ...sample }: Pick<ISoundOccurrenceSample, "rmsDistanceMeters" | "sound" | "emitter">): IHeard | null {
    let propagation: IAutoMovieProductionSoundEvent["propagation"];
    if (profile) {
      let end: number = Math.min(
        edit.count,
        frameIndex(span.activeEnd, edit.display.rate, "ceiling") ?? edit.count,
      );
      const boundary: IRatio | undefined = edit.boundaries.get(end - 1);
      if (boundary && orderTime(boundary, span.activeEnd) === 0n) --end;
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
        work,
      );
      if (!arrival.success) {
        for (const error of arrival.errors)
          errors.push({ ...error, path, location: { filmTime: filmSecond, point: sample.emitter } });
        return null;
      }
      propagation = arrival.value;
    }
    return propagation ? { propagation } : {};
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
  const search: ReturnType<typeof prepareSolidSearch> = prepareSolidSearch();
  const edgeCache: Map<IAutoMovieRigSolid, ContactEdges | null> = new Map();
  const acoustics = new Map<IAutoMovieCompiledEnvironment, preparePlaceAcoustics.IHandle | null>();
  const playPlacementBodies: Map<
    IShotReader,
    ReadonlyMap<
      string,
      { readonly bodyIndex: number; readonly restFrame: IAutoMovieRigidTransform }
    >
  > = new Map();
  const playSamplesBySecond: Map<
    IShotReader,
    Map<string, IAutoMovieStagedSample>
  > = new Map();

  const referenceMeters: number =
    profile?.distanceGain?.kind === "inverse-distance-v1"
      ? profile.distanceGain.referenceMeters
      : 1;
  function placementBodiesFor(
    play: IShotReader,
  ): ReadonlyMap<
    string,
    { readonly bodyIndex: number; readonly restFrame: IAutoMovieRigidTransform }
  > {
    const cached = playPlacementBodies.get(play);
    if (cached !== undefined) return cached;
    const indexByBodyId: Map<string, number> = new Map();
    for (let i: number = 0; i < play.staged.motion.bodies.length; ++i) {
      indexByBodyId.set(play.staged.motion.bodies[i]!.id, i);
    }
    const map: Map<
      string,
      { readonly bodyIndex: number; readonly restFrame: IAutoMovieRigidTransform }
    > = new Map();
    for (const [bodyId, placement] of play.staged.placed.entries()) {
      const bodyIndex = indexByBodyId.get(bodyId);
      if (bodyIndex === undefined) continue;
      map.set(placement.id, { bodyIndex, restFrame: placement.frame });
    }
    playPlacementBodies.set(play, map);
    return map;
  }
  function stagedSampleFor(
    play: IShotReader,
    second: number,
    side?: "left" | "right",
  ): IAutoMovieStagedSample {
    let cache = playSamplesBySecond.get(play);
    if (cache === undefined) {
      cache = new Map();
      playSamplesBySecond.set(play, cache);
    }
    const sampleKey: string = `${second}:${side ?? ""}`;
    const cached = cache.get(sampleKey);
    if (cached !== undefined) return cached;
    const sample = play.staged.read(second, side);
    cache.set(sampleKey, sample);
    return sample;
  }
  function placeAcousticsFor(
    stage: IAutoMovieCompiledEnvironment | null | undefined,
  ): preparePlaceAcoustics.IHandle | null {
    if (
      stage === null ||
      stage === undefined ||
      production.stages?.roomFaces === undefined
    ) {
      return null;
    }
    // Distinct poses can retain the same layout key but close different openings.
    if (acoustics.has(stage)) return acoustics.get(stage)!;
    const readFaces = production.stages.roomFaces;
    const reportedSet = new Set<string>();
    work?.debit("operations");
    const handle: preparePlaceAcoustics.IHandle | null = preparePlaceAcoustics(
      stage,
      (spaceId: string): readonly IAutoMovieEnvironmentRoomFace[] | null => {
        const res = readFaces(stage, spaceId);
        if (res === undefined) return null;
        if (!reportedSet.has(spaceId)) {
          reportedSet.add(spaceId);
          for (const warning of res.warnings ?? []) {
            warnings.push({
              ...productionSoundFinding(
                "coverage",
                warning.path,
                warning.value,
                warning.expected,
                warning.reason,
                warning.fix,
              ),
              severity: "warning",
              ...(warning.location === undefined
                ? {}
                : { location: warning.location }),
            });
          }
          if (!res.success) {
            for (const err of res.errors) {
              errors.push({
                ...productionSoundFinding(
                  "coverage",
                  err.path,
                  err.value,
                  err.expected,
                  err.reason,
                  err.fix,
                ),
                ...(err.location === undefined ? {} : { location: err.location }),
              });
            }
          }
        }
        return res.value ?? null;
      },
      undefined,
      { constructionLossDb: resolveConstructionLossDb },
    );
    acoustics.set(stage, handle);
    return handle;
  }
  function openingSpanMeters(
    opening: IAutoMovieEnvironmentRoomFace.IOpening,
  ): number {
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    for (const p of opening.outline) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.z < minZ) minZ = p.z;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
      if (p.z > maxZ) maxZ = p.z;
    }
    if (minX === Infinity) return 1;
    const dx: number = maxX - minX;
    const dy: number = maxY - minY;
    const dz: number = maxZ - minZ;
    const horiz: number = AutoMovieGeometryMath.hypot(dx, dz);
    return horiz > 1e-6 ? horiz : Math.max(dy, 1e-6);
  }
  const framesByStage = new WeakMap<
    IAutoMovieCompiledEnvironment,
    ReadonlyMap<string, IAutoMovieRigidTransform>
  >();
  function derivePlaceResponse(
    play: IShotReader,
    sample: Pick<
      IAutoMovieProductionSoundEvent,
      "emitter" | "listener" | "distanceMeters" | "sound" | "acousticResponse"
    >,
    second: number,
    side?: "left" | "right",
  ): { readonly acousticResponse?: IAutoMovieProductionAcousticResponse } {
    if (
      sample.acousticResponse !== undefined ||
      sample.sound?.room !== undefined
    ) {
      return {};
    }
    const activeStage: IAutoMovieCompiledEnvironment | null =
      play.stageAt !== undefined ? play.stageAt(second, side) : play.stage;
    const handle: preparePlaceAcoustics.IHandle | null =
      placeAcousticsFor(activeStage);
    if (handle === null) return {};
    const posedPlacements: ReadonlySet<string> | undefined =
      play.posedPlacementsAt?.(second, side);
    const activePlacementFrame = (placementId: string): IAutoMovieRigidTransform | undefined => {
      if (!activeStage) return undefined;
      let frames = framesByStage.get(activeStage);
      if (!frames) {
        const indexed = new Map<string, IAutoMovieRigidTransform>();
        work?.debit("operations", activeStage.placements.length);
        for (const { id, frame } of activeStage.placements) indexed.set(id, frame);
        framesByStage.set(activeStage, indexed);
        frames = indexed;
      }
      return frames.get(placementId);
    };
    const dynamicFillScale: preparePlaceAcoustics.DynamicFillScale = (
      placementId: string,
      opening: IAutoMovieEnvironmentRoomFace.IOpening,
    ): number => {
      if (posedPlacements?.has(placementId)) return 1;
      const bound = placementBodiesFor(play).get(placementId);
      if (bound === undefined) return 1;
      const staged = stagedSampleFor(play, second, side);
      const bodyState: IAutoMovieStagedSampleBody | undefined =
        staged.bodies[bound.bodyIndex];
      if (bodyState === undefined || bodyState.type !== "present") return 0;
      const posed: IAutoMovieRigidTransform =
        AutoMovieKinematicsStagedSampling.linkFrame(bodyState, 0);
      const restFrame: IAutoMovieRigidTransform =
        activePlacementFrame(placementId) ?? bound.restFrame;
      const rel: IAutoMovieRigidTransform =
        AutoMovieGeometryRigidTransform.prepareCompose(
          AutoMovieGeometryRigidTransform.inverse(restFrame),
        )(posed);
      const wAbs: number = Math.min(1, Math.abs(rel.rotation.w));
      const angle: number = 2 * AutoMovieGeometryMath.acos(wAbs);
      const hingeScale: number = Math.max(0, AutoMovieGeometryMath.cos(angle));
      const disp: number = AutoMovieGeometryMath.hypot(
        rel.position.x,
        rel.position.y,
        rel.position.z,
      );
      const span: number = openingSpanMeters(opening);
      const slideScale: number = Math.max(0, 1 - disp / span);
      return Math.max(0, Math.min(1, hingeScale * slideScale));
    };
    work?.debit("operations");
    const response: IAutoMovieProductionAcousticResponse | null =
      handle.resolveIfEnclosed !== undefined
        ? handle.resolveIfEnclosed(
            sample.emitter,
            sample.listener,
            sample.distanceMeters,
            sample.sound?.referenceMeters ?? referenceMeters,
            dynamicFillScale,
          )
        : handle.resolve(
            sample.emitter,
            sample.listener,
            sample.distanceMeters,
            sample.sound?.referenceMeters ?? referenceMeters,
            dynamicFillScale,
          );
    return response === null ? {} : { acousticResponse: response };
  }
  for (const event of production.events) {
    if (event.frame === null || failures.length || !sounds(event)) continue;
    const { shotId: shot, id } = event;
    const entry: number = production.entryIndex(event.entryId)!;
    const span: ISpan = edit.spans[entry]!;
    if (!heardAt(edit, span, event.frame)) continue;
    const path: string = `$input.entries[${span.index}].events[${JSON.stringify(id)}]`;
    work?.debit("operations");
    const result: ReturnType<typeof stagedOccurrence> = stagedOccurrence(
      production.plays.get(event.entryId)!,
      event,
      path,
      search,
      edgeCache,
      claims.get(event),
    );
    for (const finding of result.warnings ?? [])
      warnings.push({ ...finding, location: { ...finding.location, filmTime: event.filmSecond } });
    if (!result.success) {
      for (const error of result.errors)
        errors.push({ ...error, location: { ...error.location, filmTime: event.filmSecond } });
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
    const heard: IHeard | null = propagate(
      span,
      frame,
      path,
      event.filmSecond,
      { rmsDistanceMeters, ...sample },
    );
    if (!heard) continue;
    let soundId: string = `${entry}:${shot}:${id}`;
    let seedKey: string = `${production.sequenceId}|${entry}|${shot}|${id}|${frame}`;
    if ((counts.get(event.entryId)?.get(id) ?? 0) > 1) {
      const origin: string = event.staged ? "touch" : "event";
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
    const play: IShotReader = production.plays.get(event.entryId)!;
    const placeResponse = derivePlaceResponse(play, sample, filmSecond);
    events.push({
      ...sample,
      ...placeResponse,
      id: soundId,
      event: id,
      shot,
      frame,
      timeSeconds: displayTime(t),
      ...heard,
      seed: AutoMovieGeometryCounterRandomOperations.hashFnv1a32(seedKey),
    });
  }
  for (const [entryId, play] of failures.length ? [] : production.plays) {
    const entry: number = production.entryIndex(entryId)!;
    const span: ISpan | undefined = edit.spans[entry];
    if (!span) continue;
    const [start, end] = filmInterval(span);
    const rate: number = displayTime(span.speed);
    for (const slide of slides(play.staged, { start, end }, rate / fps, search)) {
      const { second } = slide;
      const id: string = `${addressText(slide.relation.statement)}@slide`;
      const path: string = `$input.entries[${span.index}].events[${JSON.stringify(id)}]`;
      work?.debit("operations");
      const result: ReturnType<typeof slideOccurrence> = slideOccurrence(
        play,
        slide,
        rate,
        path,
      );
      warnings.push(
        ...(result.warnings ?? []).map((finding) => ({ ...finding, location: { ...finding.location, filmTime: second } })),
      );
      if (!result.success)
        errors.push(...result.errors.map((error) => ({ ...error, location: { ...error.location, filmTime: second } })));
      if (!result.value) continue;
      const frame: number | null = frameIndex(
        outputTime(span, subtractTime(exactSeconds(second), span.origin)),
        edit.display.rate,
        "ceiling",
      );
      const t: IRatio | null = frame === null
        ? null
        : heardAt(edit, span, frame);
      const heard: IHeard | null = frame === null || !t
        ? null
        : propagate(span, frame, path, second, result.value);
      if (frame === null || !t || !heard) continue;
      const { rmsDistanceMeters: _, ...sample } = result.value;
      const { id: shot } = play.binding.shot;
      const soundId: string = `${entry}:${shot}:${id}`;
      const placeResponse = derivePlaceResponse(play, sample, second);
      events.push({
        ...sample,
        ...placeResponse,
        id: soundId,
        event: id,
        shot,
        kind: "contact",
        frame,
        timeSeconds: displayTime(t),
        ...heard,
        seed: AutoMovieGeometryCounterRandomOperations.hashFnv1a32(
          `${production.sequenceId}|${soundId}|${frame}`,
        ),
      });
    }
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

/** The way of a sound through the air, or nothing where no profile tells it. */
type IHeard = Pick<IAutoMovieProductionSoundEvent, "propagation">;
