import type {
  IAutoMovieCompilerFilm,
  IAutoMovieMotionTakeAnchor,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import { displayTime } from "../edit-clock/displayTime";
import type { ProductionReader } from "../reader/ProductionReader";
import { isDeclaredEvent } from "../reader/isDeclaredEvent";
import { playedFrame } from "./playedFrame";

export function takePrefix(
  reader: ProductionReader,
  anchor: IAutoMovieMotionTakeAnchor,
): unknown {
  const through: number = anchor.outputSeconds;
  function included(second: number): boolean {
    return second < through || (second === through && anchor.side === "after");
  }
  // reader.events is sorted ascending by productionSecond; binary-search the cutoff to skip future events.
  const allEvents: readonly IAutoMovieCompilerFilm.IEvent[] = reader.events;
  let lo: number = 0;
  let hi: number = allEvents.length;
  while (lo < hi) {
    const mid: number = (lo + hi) >> 1;
    if (included(allEvents[mid]!.productionSecond)) lo = mid + 1;
    else hi = mid;
  }
  const events: IAutoMovieCompilerFilm.IEvent[] = allEvents.slice(0, lo);
  // A later change of the staging may renumber the bodies and relations of its motion.
  function named({ staged, ...event }: IAutoMovieCompilerFilm.IEvent): object {
    if (!staged) return event;
    const { relation, bodies, ...happened } = staged;
    const { motion } = reader.plays.get(event.entryId)!.staged;
    return {
      ...event,
      staged: {
        ...happened,
        bodies: [...bodies].map((body): string => motion.bodies[body]!.id),
      },
    };
  }
  const visibleByEntry: Map<string, Set<string>> = new Map();
  for (const event of events) {
    if (!isDeclaredEvent(event)) continue;
    let ids: Set<string> | undefined = visibleByEntry.get(event.entryId);
    if (!ids) {
      ids = new Set();
      visibleByEntry.set(event.entryId, ids);
    }
    ids.add(event.id);
  }
  const entries: unknown[] = [];
  for (const span of reader.bound.edit.spans) {
    if (!included(span.entry.activeStart)) break;
    const binding: IBinding | undefined = reader.bound.bindings.get(
      span.entry.entryId,
    );
    if (!binding) {
      entries.push(span.entry);
      continue;
    }
    const { events: authored, source, ...shot } = binding.shot;
    const visible: ReadonlySet<string> | undefined = visibleByEntry.get(
      span.entry.entryId,
    );
    entries.push({
      shot,
      scene: binding.scene,
      sceneName: binding.sceneName,
      staging: binding.staging.selection,
      ...(binding.before.length ? { before: binding.before } : {}),
      environment: binding.environment,
      events: authored?.filter((event): boolean => visible?.has(event.id) ?? false),
      entry: span.entry.entryId,
      start: span.entry.start,
      activeStart: span.entry.activeStart,
      end: Math.min(through, span.entry.end),
      activeEnd: Math.min(through, span.entry.activeEnd),
      offset: displayTime(span.offset),
      origin: displayTime(span.origin),
      speed: displayTime(span.speed),
      transition: included(
        span.entry.end - (span.entry.play?.transition?.inOffset ?? 0),
      )
        ? span.entry.play?.transition
        : null,
    });
  }
  const layers: unknown[] = [];
  for (
    const { entry, offset, origin, speed, weights } of
    reader.bound.edit.layers
  ) {
    if (!included(entry.start)) continue;
    const binding: IBinding = reader.bound.bindings.get(entry.entryId)!;
    const { shot, scene, sceneName, staging, before, environment } = binding;
    layers.push({
      shot,
      scene,
      sceneName,
      staging: staging.selection,
      ...(before.length ? { before } : {}),
      environment,
      entry: entry.entryId,
      start: entry.start,
      end: Math.min(through, entry.end),
      offset: displayTime(offset),
      origin: displayTime(origin),
      speed: displayTime(speed),
      weights,
    });
  }
  const join: ReturnType<IAutoMovieProductionReader["read"]> = anchor.side === "before"
    ? reader.present(through, "left")
    : reader.read(through);
  if (!join.success) return null;
  return {
    sequence: reader.sequenceId,
    rate: reader.rate,
    profile: reader.bound.sequence.propagationProfile ?? null,
    entries,
    layers,
    events: events.map(named),
    picture: playedFrame(join.value).picture,
  };
}
