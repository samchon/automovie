import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerDependency,
  IAutoMovieCompilerFilm,
} from "@automovie/interface";

import type { IBoundEdit } from "../binding/IBoundEdit";
import type { ILayerSpan } from "../edit-clock/ILayerSpan";
import type { IRatio } from "../edit-clock/IRatio";
import type { ISpan } from "../edit-clock/ISpan";
import { displayTime } from "../edit-clock/displayTime";
import { subtractTime } from "../edit-clock/subtractTime";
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
 * files. The identity includes the digest that the sequence's asset records state
 * for each of these files, because a font or image with other bytes is not drawn. Fails
 * closed (`complete: false, identity: null, files: []`) whenever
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

  // Render places primary plays before layer clips. Never let an omitted
  // or failed first binding borrow the clock of a later namesake.
  const placed = new Map<string, string>();
  for (const [id, span] of spanByEntryId) {
    const name = span.entry.play?.shotId;
    if (name !== undefined && !placed.has(name)) placed.set(name, id);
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

  // A layer can split a long play into many spans. Describe its complete
  // occurrence list once, including staged events and group annotations.
  const eventDigests = new Map<string, string>();
  for (const [entryId, list] of eventsByEntryId)
    eventDigests.set(entryId, AutoMovieGeometryPlainContentOperations.digestPlainContent(list));

  // The last record of a path counts, as in font admission.
  const recorded: Map<string, string> = new Map();
  for (const { path, digest } of bound.sequence.ledger?.assets ?? [])
    recorded.set(path, digest);

  const sequenceComplete: boolean =
    bound.sequenceDependency !== undefined &&
    bound.sequenceDependency.complete &&
    bound.sequenceDependency.digest !== null;

  interface IEdge {
    readonly id: string;
    readonly placement: unknown;
    dependency?: string;
  }

  interface ICollectedEntry {
    readonly complete: boolean;
    readonly digests: readonly string[];
    readonly files: readonly string[];
    readonly screens: readonly IEdge[];
    identity?: string;
    /** The same occurrence can appear in multiple intervals split by overlays. */
    payload?: object;
  }

  const failed: ICollectedEntry = { complete: false, digests: [], files: [], screens: [] };
  const entryCache = new Map<string, ICollectedEntry>();

  function readEntry(entryId: string): ICollectedEntry {
    const span = spanByEntryId.get(entryId);
    if (!span) return failed;
    if (!span.entry.play) return { complete: true, digests: [], files: [], screens: [] };
    const play = plays.get(entryId);
    const deps = playDependencies?.get(entryId);
    if (!play || !deps?.length) return failed;
    const digests: string[] = [];
    for (const dep of deps) {
      const digest = dep.complete ? dep.digest : null;
      if (digest === null) return failed;
      digests.push(digest);
    }
    const screens: IEdge[] = [];
    const files = new Set<string>();
    const shot = play.binding.shot;
    for (const font of shot.fonts ?? []) {
      if (font.kind === "asset") files.add(font.asset);
    }
    for (const ev of shot.events ?? []) {
      if (ev.sound?.source?.type === "recording") {
        files.add(ev.sound.source.asset);
      }
    }
    for (const track of shot.surfaceGraphics ?? []) {
      const carriedForNode: ReadonlySet<string> | undefined =
        play.carriedImageIds?.get(track.node);
      for (const key of track.keys) {
        for (const layer of key.graphic.layers) {
          if (layer.kind === "footage") {
            if (layer.source.type === "sequence") {
              for (const frameAsset of layer.source.frames) {
                files.add(frameAsset);
              }
            } else {
              files.add(layer.source.asset);
            }
          } else if (layer.kind === "image") {
            if (!carriedForNode?.has(layer.asset)) {
              files.add(layer.asset);
            }
          } else if (layer.kind === "shot") {
            const targetId: string = layer.shot;
            const declaration = play.screenTargets?.get(targetId);
            const id = declaration?.entryId;
            if (!targetId.trim() || id === undefined || id !== placed.get(targetId)) {
              return failed;
            }
            const targetReader: IShotReader | undefined = plays.get(id);
            const target: ISpan | undefined = spanByEntryId.get(id);
            if (!targetReader || !target || target.entry.play?.shotId !== targetId ||
              targetReader.binding !== bound.bindings.get(id)) {
              return failed;
            }
            const { range, selection } = targetReader.binding;
            // A failed inverse can select a different central play. Refuse
            // narrow reuse when that fallback is outside this occurrence.
            const start = layer.trimStart ?? 0;
            const duration = displayTime(subtractTime(range.end, range.start));
            const end = Math.min(layer.trimEnd ?? duration, duration);
            const rate = layer.rate ?? 1;
            if (declaration?.duration !== duration ||
                !(rate > 0 && rate < Infinity)) return failed;
            const showing = play.binding.range;
            const shown = displayTime(subtractTime(showing.end, showing.start));
            const last = layer.afterEnd === "loop"
              ? end : Math.min(end, start + Math.max(0, shown - key.time) * rate);
            const { central } = target.entry.play;
            if (isLayerSpan(target) || target.entry.activeStart !== target.entry.start ||
              target.entry.activeEnd !== target.entry.end ||
              !(start >= central.start && start < end && last <= central.end)) return failed;
            screens.push({ id, placement: {
              from: entryId, selection, layer, keyTime: key.time, index: target.index,
              source: [formatRatio(range.start), formatRatio(range.end)],
              ...clock(target),
            } });
          }
        }
      }
    }
    for (const file of files) if (!isSafeRelativeAssetPath(file)) return failed;
    return { complete: true, screens, digests,
      files: [...files].sort(compareText) };
  }

  // Visit each declaration once. An unfinished entry reads as incomplete on
  // a back edge. Keep direct edges ordered and hash each shared child once.
  function collectEntry(entryId: string): ICollectedEntry {
    const cached = entryCache.get(entryId);
    if (cached) return cached;
    interface IPending {
      readonly id: string;
      readonly row: ICollectedEntry;
      readonly files: Set<string>;
      next: number;
    }
    const pending: IPending[] = [];
    function open(id: string): void {
      const row = readEntry(id);
      if (!row.screens.length) entryCache.set(id, row);
      else {
        entryCache.set(id, failed);
        pending.push({ id, row, files: new Set(row.files), next: 0 });
      }
    }
    open(entryId);
    while (pending.length) {
      const current = pending[pending.length - 1]!;
      const edge = current.row.screens[current.next];
      if (!edge) {
        entryCache.set(current.id, { ...current.row, files: [...current.files].sort(compareText) });
        pending.pop();
        continue;
      }
      const child = entryCache.get(edge.id);
      if (!child) open(edge.id);
      else if (!child.complete) pending.pop();
      else {
        child.identity ??= AutoMovieGeometryPlainContentOperations.digestPlainContent({
          digests: child.digests, files: child.files, screens: child.screens,
        });
        edge.dependency = child.identity;
        for (const file of child.files) current.files.add(file);
        ++current.next;
      }
    }
    return entryCache.get(entryId)!;
  }

  function clock(span: ISpan) {
    return {
      start: formatRatio(span.start),
      end: formatRatio(span.end),
      activeStart: formatRatio(span.activeStart),
      activeEnd: formatRatio(span.activeEnd),
      origin: formatRatio(span.origin),
      offset: formatRatio(span.offset),
      speed: formatRatio(span.speed),
      central: span.entry.play?.central ?? null,
      trim: span.entry.play?.trim ?? null,
      transition: span.entry.play?.transition ?? null,
      ...(isLayerSpan(span) ? { segments: span.segments, weights: span.weights } : {}),
    };
  }

  function sameFrame(a: IAutoMovieCompilerFilm.IFrame, b: IAutoMovieCompilerFilm.IFrame): boolean {
    if (a.live !== b.live || a.transition?.kind !== b.transition?.kind ||
      a.entries.length !== b.entries.length) return false;
    for (let i: number = 0; i < a.entries.length; ++i)
      if (a.entries[i] !== b.entries[i]) return false;
    return true;
  }

  const out: IAutoMovieCompilerFilm.IFrameDependency[] = [];
  let startFrame: number = 0;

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
    const spanEvents: string[] = [];

    for (const entryId of first.entries) {
      const collected: ICollectedEntry = collectEntry(entryId);
      if (!collected.complete) {
        complete = false;
        break;
      }
      for (const file of collected.files) filesSet.add(file);
      let entry = collected.payload;
      if (entry === undefined) {
        const span: ISpan | undefined = spanByEntryId.get(entryId);
        if (span === undefined) {
          complete = false;
          break;
        }
        entry = {
          entryId,
          selection: bound.bindings.get(entryId)?.selection,
          type: span.entry.type,
          ...(span.entry.type === "gap" ? { filler: span.entry.filler } : {}),
          ...(span.entry.play ? { shotId: span.entry.play.shotId } : {}),
          ...clock(span),
          screens: collected.screens,
          digests: collected.digests,
        };
        if (bound.edit.layers.length) collected.payload = entry;
      }
      activeEntries.push(entry);

      const entryEvents = eventDigests.get(entryId);
      if (entryEvents !== undefined) spanEvents.push(entryEvents);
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
    const records: string[][] = files.flatMap((file): string[][] => {
      const digest: string | undefined = recorded.get(file);
      return digest === undefined ? [] : [[file, digest]];
    });
    const payload = {
      v: 5,
      rate: schedule.rate,
      propagationProfile: bound.sequence.propagationProfile ?? null,
      startFrame,
      endFrame,
      live: first.live,
      transitionKind: first.transition?.kind ?? null,
      entries: activeEntries,
      events: spanEvents,
      files,
      ...(records.length ? { records } : {}),
    };
    const identity = AutoMovieGeometryPlainContentOperations.digestPlainContent(payload);
    out.push({
      startFrame,
      endFrame,
      complete: true,
      identity,
      files,
    });
  }

  for (let i: number = 1; i < frames.length; ++i) {
    if (!sameFrame(frames[i]!, frames[startFrame]!)) {
      flush(i);
      startFrame = i;
    }
  }
  flush(frames.length);
  return out;
}
