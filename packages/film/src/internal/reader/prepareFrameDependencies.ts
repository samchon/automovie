import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  IAutoMovieCompilerDependency,
  IAutoMovieCompilerFilm,
} from "@automovie/interface";

import type { IBoundEdit } from "../binding/IBoundEdit";
import type { ILayerSpan } from "../edit-clock/ILayerSpan";
import type { IRatio } from "../edit-clock/IRatio";
import type { ISpan } from "../edit-clock/ISpan";
import type { IShotReader } from "./IShotReader";

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function formatRatio(r: IRatio): string {
  return `${r.n}/${r.d}`;
}

function isSafeRelativeAssetPath(asset: string): boolean {
  if (asset.length === 0 || asset.trim().length === 0) return false;
  if (
    asset.startsWith("/") ||
    asset.includes("\\") ||
    asset.includes(":") ||
    asset.includes("\0")
  ) {
    return false;
  }
  const segments: readonly string[] = asset.split("/");
  for (const segment of segments) {
    if (segment === "" || segment === "." || segment === "..") return false;
  }
  return true;
}

function isLayerSpan(span: ISpan): span is ILayerSpan {
  return "weights" in span;
}

/**
 * Compute contiguous half-open frame dependency spans (`[startFrame, endFrame)`)
 * tiling `[0, schedule.frames.length)` once per prepared production (#8001).
 *
 * Reuses Compiler-tracked `IAutoMovieCompilerDependency` digests captured during
 * binding and preparation (never re-serializing scenes per frame), folds clock
 * geometry, transitions, overlay layers, transitive practical screen `"shot"`
 * targets, active sound events, and sorted production-relative external asset
 * files. Fails closed (`complete: false, identity: null, files: []`) whenever
 * any active dependency or asset path is untracked or incomplete.
 */
export function prepareFrameDependencies(props: {
  readonly bound: IBoundEdit;
  readonly schedule: Pick<IAutoMovieCompilerFilm.ISchedule, "rate" | "frames">;
  readonly plays: ReadonlyMap<string, IShotReader>;
  readonly events: readonly IAutoMovieCompilerFilm.IEvent[];
  readonly playDependencies?: ReadonlyMap<
    string,
    readonly IAutoMovieCompilerDependency[]
  >;
}): readonly IAutoMovieCompilerFilm.IFrameDependency[] {
  const { bound, schedule, plays, events, playDependencies } = props;
  const frames: readonly IAutoMovieCompilerFilm.IFrame[] = schedule.frames;
  if (frames.length === 0) return [];

  const spanByEntryId: Map<string, ISpan> = new Map();
  for (const span of bound.edit.spans) {
    spanByEntryId.set(span.entry.entryId, span);
  }
  for (const layer of bound.edit.layers) {
    spanByEntryId.set(layer.entry.entryId, layer);
  }

  // Index prepared plays and their Compiler dependencies by shotId for transitive screen `"shot"` lookups.
  const readerByShotId: Map<string, IShotReader> = new Map();
  const depsByShotId: Map<string, readonly IAutoMovieCompilerDependency[]> =
    new Map();
  for (const [entryId, reader] of plays) {
    const shotId: string = reader.binding.shot.id;
    if (!readerByShotId.has(shotId)) readerByShotId.set(shotId, reader);
    const deps = playDependencies?.get(entryId);
    if (deps !== undefined && !depsByShotId.has(shotId)) {
      depsByShotId.set(shotId, deps);
    }
  }

  // Pre-index sound events by entryId once (O(events)) instead of scanning per span.
  const eventsByEntryId: Map<string, IAutoMovieCompilerFilm.IEvent[]> =
    new Map();
  for (const event of events) {
    let list: IAutoMovieCompilerFilm.IEvent[] | undefined =
      eventsByEntryId.get(event.entryId);
    if (list === undefined) {
      list = [];
      eventsByEntryId.set(event.entryId, list);
    }
    list.push(event);
  }

  const sequenceComplete: boolean =
    bound.sequenceDependency !== undefined &&
    bound.sequenceDependency.complete &&
    bound.sequenceDependency.digest !== null;

  interface ICollectedEntry {
    readonly complete: boolean;
    readonly digests: readonly string[];
    readonly files: readonly string[];
  }

  const entryCache: Map<string, ICollectedEntry> = new Map();

  function collectEntry(entryId: string): ICollectedEntry {
    const cached: ICollectedEntry | undefined = entryCache.get(entryId);
    if (cached !== undefined) return cached;

    const span: ISpan | undefined = spanByEntryId.get(entryId);
    if (span === undefined) {
      const fail: ICollectedEntry = { complete: false, digests: [], files: [] };
      entryCache.set(entryId, fail);
      return fail;
    }
    if (!span.entry.play) {
      const gap: ICollectedEntry = { complete: true, digests: [], files: [] };
      entryCache.set(entryId, gap);
      return gap;
    }

    const play: IShotReader | undefined = plays.get(entryId);
    const deps: readonly IAutoMovieCompilerDependency[] | undefined =
      playDependencies?.get(entryId);
    if (play === undefined || deps === undefined || deps.length === 0) {
      const fail: ICollectedEntry = { complete: false, digests: [], files: [] };
      entryCache.set(entryId, fail);
      return fail;
    }

    let complete: boolean = true;
    const digestSet: Set<string> = new Set();
    const fileSet: Set<string> = new Set();
    const visitedShots: Set<string> = new Set();

    function addDeps(
      list: readonly IAutoMovieCompilerDependency[] | undefined,
    ): void {
      if (list === undefined || list.length === 0) {
        complete = false;
        return;
      }
      for (const dep of list) {
        if (!dep.complete || dep.digest === null) {
          complete = false;
          return;
        }
        digestSet.add(dep.digest);
      }
    }

    function addFile(asset: string): void {
      if (!isSafeRelativeAssetPath(asset)) {
        complete = false;
        return;
      }
      fileSet.add(asset);
    }

    function visitShot(
      reader: IShotReader,
      shotDeps: readonly IAutoMovieCompilerDependency[] | undefined,
    ): void {
      const shot = reader.binding.shot;
      if (visitedShots.has(shot.id)) return;
      visitedShots.add(shot.id);
      addDeps(shotDeps);
      if (!complete) return;

      for (const font of shot.fonts ?? []) {
        if (font.kind === "asset") addFile(font.asset);
      }
      for (const ev of shot.events ?? []) {
        if (ev.sound?.source?.type === "recording") {
          addFile(ev.sound.source.asset);
        }
      }
      for (const track of shot.surfaceGraphics ?? []) {
        const carriedForNode: ReadonlySet<string> | undefined =
          reader.carriedImageIds?.get(track.node);
        for (const key of track.keys) {
          for (const layer of key.graphic.layers) {
            if (layer.kind === "footage") {
              if (layer.source.type === "sequence") {
                for (const frameAsset of layer.source.frames) {
                  addFile(frameAsset);
                }
              } else {
                addFile(layer.source.asset);
              }
            } else if (layer.kind === "image") {
              if (!carriedForNode?.has(layer.asset)) {
                addFile(layer.asset);
              }
            } else if (layer.kind === "shot") {
              const targetId: string = layer.shot.trim();
              if (!targetId) {
                complete = false;
                return;
              }
              const targetReader: IShotReader | undefined =
                readerByShotId.get(targetId);
              const targetDeps = depsByShotId.get(targetId);
              if (targetReader === undefined || targetDeps === undefined) {
                complete = false;
                return;
              }
              visitShot(targetReader, targetDeps);
              if (!complete) return;
            }
          }
        }
      }
    }

    visitShot(play, deps);
    const result: ICollectedEntry = complete
      ? {
          complete: true,
          digests: [...digestSet].sort(compareText),
          files: [...fileSet].sort(compareText),
        }
      : { complete: false, digests: [], files: [] };
    entryCache.set(entryId, result);
    return result;
  }

  function frameKey(frame: IAutoMovieCompilerFilm.IFrame): string {
    return `${frame.entries.join("\0")}\u0001${frame.live ?? ""}\u0001${frame.transition?.kind ?? ""}`;
  }

  const out: IAutoMovieCompilerFilm.IFrameDependency[] = [];
  let startFrame: number = 0;
  let currentKey: string = frameKey(frames[0]!);

  function flush(endFrame: number): void {
    const first: IAutoMovieCompilerFilm.IFrame = frames[startFrame]!;
    if (!sequenceComplete) {
      out.push({
        startFrame,
        endFrame,
        complete: false,
        identity: null,
        files: [],
      });
      return;
    }

    let complete: boolean = true;
    const filesSet: Set<string> = new Set();
    const activeEntries: unknown[] = [];
    const spanEvents: unknown[] = [];

    for (const entryId of first.entries) {
      const collected: ICollectedEntry = collectEntry(entryId);
      if (!collected.complete) {
        complete = false;
        break;
      }
      for (const file of collected.files) filesSet.add(file);
      const span: ISpan | undefined = spanByEntryId.get(entryId);
      if (span === undefined) {
        complete = false;
        break;
      }
      activeEntries.push({
        entryId,
        type: span.entry.type,
        ...(span.entry.type === "gap" ? { filler: span.entry.filler } : {}),
        ...(span.entry.play
          ? {
              shotId: span.entry.play.shotId,
              transition: span.entry.play.transition ?? null,
            }
          : {}),
        start: formatRatio(span.start),
        end: formatRatio(span.end),
        activeStart: formatRatio(span.activeStart),
        activeEnd: formatRatio(span.activeEnd),
        origin: formatRatio(span.origin),
        offset: formatRatio(span.offset),
        speed: formatRatio(span.speed),
        ...(isLayerSpan(span)
          ? {
              segments: span.segments,
              weights: span.weights,
            }
          : {}),
        digests: collected.digests,
      });

      const entryEvents = eventsByEntryId.get(entryId);
      if (entryEvents !== undefined) {
        for (const ev of entryEvents) {
          spanEvents.push({
            id: ev.id,
            entryId: ev.entryId,
            shotId: ev.shotId,
            productionSecond: ev.productionSecond,
            shotSecond: ev.shotSecond,
            filmSecond: ev.filmSecond,
            frame: ev.frame,
          });
        }
      }
    }

    if (!complete) {
      out.push({
        startFrame,
        endFrame,
        complete: false,
        identity: null,
        files: [],
      });
      return;
    }

    const files: string[] = [...filesSet].sort(compareText);
    const payload = {
      v: 1,
      rate: schedule.rate,
      propagationProfile: bound.sequence.propagationProfile ?? null,
      startFrame,
      endFrame,
      live: first.live,
      transitionKind: first.transition?.kind ?? null,
      entries: activeEntries,
      events: spanEvents,
      files,
    };
    const identity: string = AutoMovieGeometryPicture.digestAutoMovieBytes(
      new Uint8Array(
        AutoMovieGeometryPicture.utf8Bytes(JSON.stringify(payload)),
      ),
    );
    out.push({
      startFrame,
      endFrame,
      complete: true,
      identity,
      files,
    });
  }

  for (let i: number = 1; i < frames.length; ++i) {
    const key: string = frameKey(frames[i]!);
    if (key !== currentKey) {
      flush(i);
      startFrame = i;
      currentKey = key;
    }
  }
  flush(frames.length);
  return out;
}
