import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieResult,
  IAutoMovieSequence,
  IAutoMovieSequenceDisplay,
  IAutoMovieTransition,
} from "@automovie/interface";

import { filmFinding } from "../diagnostics/filmFinding";
import { playFailure } from "../diagnostics/playFailure";
import type { IPreparedFrameClock } from "../production-clock/IPreparedFrameClock";
import { exactFrameCount } from "../production-clock/exactFrameCount";
import { prepareFrameClock } from "../production-clock/prepareFrameClock";
import type { IEdit } from "./IEdit";
import type { IRatio } from "./IRatio";
import type { ISourceEvent } from "./ISourceEvent";
import type { ISourceRange } from "./ISourceRange";
import type { ISpan } from "./ISpan";
import { addTime } from "./addTime";
import { displayTime } from "./displayTime";
import { exactSeconds } from "./exactSeconds";
import { frameIndex } from "./frameIndex";
import { frameTime } from "./frameTime";
import { isTransitionCurve } from "./isTransitionCurve";
import { layoutLayers } from "./layoutLayers";
import { scaleTime } from "./scaleTime";
import { subtractTime } from "./subtractTime";

// OpenTimelineIO 363d71e8a986 track.cpp:221–271 and item.cpp:60–85.
// GES 46ac40e2df22 ges-auto-transition.c:62–89 and ges-timeline-tree.c:856–907.
export function layoutEdit(
  sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence>,
  sources: ReadonlyMap<string, ISourceRange>,
  failures?: ReadonlyMap<number, ReturnType<typeof playFailure>>,
): IAutoMovieResult<IEdit, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null> {
  const errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] = [];
  const spans: ISpan[] = [];
  const clock: IPreparedFrameClock | null = prepareFrameClock(sequence.rate);
  const ids: Set<string> = new Set();
  const zero: IRatio = exactSeconds(0);
  const one: IRatio = exactSeconds(1);
  let cursor: IRatio = zero;
  function fault(i: number, field: string, value: unknown, reason: string, fix: string): void {
    errors.push(filmFinding("film.edit", "edit", i < 0 ? [field] : ["entries", i, field],
      value, "An invertible edit inside the available source", reason, fix));
  }
  if (clock === null) fault(-1, "rate", sequence.rate, "Invalid output rate.", "Use positive safe integer terms.");
  if (!sequence.entries.length) fault(-1, "entries", [], "The edit has no picture.", "Add a play or filled gap.");
  for (const [i, input] of sequence.entries.entries()) {
    const entryId: string = input.id;
    if (ids.has(entryId)) fault(i, "id", entryId, "Repeated entry id.", "Give each play or gap its own id.");
    ids.add(entryId);
    const start: IRatio = cursor;
    if (input.type === "gap") {
      if (!Number.isSafeInteger(input.frames) || input.frames <= 0) {
        fault(i, "frames", input.frames, "Invalid gap length.", "Specify a positive whole number of frames.");
        continue;
      }
      if (!clock) continue;
      cursor = addTime(start, frameTime(input.frames, clock.rate));
      const end: number = displayTime(cursor);
      const begin: number = displayTime(start);
      spans.push({ start, end: cursor, activeStart: start, activeEnd: cursor,
        origin: zero, offset: zero, speed: one,
        entry: { type: "gap", entryId, frames: input.frames, filler: input.filler,
          play: null, start: begin, end, activeStart: begin, activeEnd: end } });
      continue;
    }
    const { trim, playbackRate, transition } = input;
    const before: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence>["entries"][number] | undefined =
      sequence.entries[i - 1];
    const previous: Omit<IAutoMovieTransition, "location"> | null =
      before?.type === "play" ? before.transition : null;
    const valid: boolean = playbackRate > 0;
    if (!valid) fault(i, "playbackRate", playbackRate, "The source map has no positive inverse.", "Choose a positive playback rate.");
    if (transition) {
      // Detect overflow of combined transition handle offsets.
      const span: number = transition.inOffset + transition.outOffset;
      if (
        sequence.entries[i + 1]?.type !== "play" ||
        transition.inOffset < 0 ||
        transition.outOffset < 0 ||
        span <= 0 ||
        span === Infinity
      )
        fault(i, "transition", transition, "Invalid transition or missing next play.", "Join consecutive plays with nonnegative handles of positive total length.");
      if (transition.curve && !isTransitionCurve(transition.curve))
        fault(i, "transition", transition.curve, "Invalid weights over the overlap.",
          "Give increasing keys from 0 to 1 whose two weights are nonnegative and add up to at most 1.");
    }
    const failure: ReturnType<typeof playFailure> | undefined = failures?.get(i);
    if (failure) {
      for (const issue of playFailure(i, failure).errors) errors.push(issue);
      continue;
    }
    const source: ISourceRange | undefined = sources.get(entryId);
    if (!source) {
      fault(i, "shot", input.shot.id, "No bound source.", "Select an available shot.");
      continue;
    }
    const length: IRatio = subtractTime(source.end, source.start);
    let offset: IRatio = zero;
    let limit: IRatio = length;
    if (trim?.type === "seconds") {
      // Detect overflow of trim start plus duration.
      if (trim.start < 0 || trim.duration <= 0 || trim.start + trim.duration === Infinity) {
        fault(i, "trim", trim, "Invalid central span.", "Use a nonnegative start and a positive duration.");
        continue;
      }
      offset = exactSeconds(trim.start);
      limit = addTime(offset, exactSeconds(trim.duration));
    } else if (trim?.type === "events") {
      const first: ISourceEvent[] = source.events.filter((event: ISourceEvent): boolean => event.id === trim.start);
      const last: ISourceEvent[] = source.events.filter((event: ISourceEvent): boolean => event.id === trim.end);
      if (first.length !== 1 || last.length !== 1) {
        fault(i, "trim", trim, "Each boundary must name one event.", "Choose unique events from this shot.");
        continue;
      }
      offset = first[0]!.second;
      limit = last[0]!.second;
    }
    const duration: IRatio = subtractTime(limit, offset);
    if (offset.n < 0n || duration.n <= 0n || subtractTime(length, limit).n < 0n) {
      fault(i, "trim", trim, "The trim leaves the source or reverses time.", "Select increasing bounds inside the shot.");
      continue;
    }
    if (!valid) continue;
    const speed: IRatio = exactSeconds(playbackRate);
    const played: IRatio = scaleTime(duration, { n: speed.d, d: speed.n });
    cursor = addTime(start, played);
    const head: number = previous?.inOffset ?? 0;
    const tail: number = transition?.outOffset ?? 0;
    // Detect overflow of combined adjacent transition handles.
    if (head < 0 || tail < 0 || head + tail === Infinity) {
      fault(i, "transition", { head, tail }, "Combined handles exceed clock range.", "Shorten the adjacent handles.");
      continue;
    }
    const leading: IRatio = exactSeconds(head);
    const trailing: IRatio = exactSeconds(tail);
    const activeStart: IRatio = subtractTime(start, leading);
    const activeEnd: IRatio = addTime(cursor, trailing);
    const first: IRatio = subtractTime(offset, scaleTime(leading, speed));
    const last: IRatio = addTime(limit, scaleTime(trailing, speed));
    if (first.n < 0n || subtractTime(length, last).n < 0n)
      fault(i, "trim", trim, "The transition uses unavailable source time.", "Leave enough source before and after the trim at this speed.");
    const active: IRatio = subtractTime(activeEnd, activeStart);
    for (const handle of [previous, transition])
      if (handle && handle.inOffset >= 0 && handle.outOffset >= 0 &&
        // Guard against own-sum overflow before constructing exact ratios.
        handle.inOffset + handle.outOffset < Infinity &&
        subtractTime(active, addTime(exactSeconds(handle.inOffset), exactSeconds(handle.outOffset))).n <= 0n)
        fault(i, "transition", handle, "The blend consumes a whole active play.", "Shorten the transition.");
    spans.push({
      start, end: cursor, activeStart, activeEnd, offset, speed, origin: source.start, markers: source.markers ?? [],
      entry: {
        type: "play", entryId, filler: null, start: displayTime(start), end: displayTime(cursor),
        activeStart: displayTime(activeStart), activeEnd: displayTime(activeEnd),
        play: {
          shotId: input.shot.id, playbackRate, transition, played: displayTime(active),
          central: { start: displayTime(offset), end: displayTime(limit), duration: displayTime(duration) },
          trim: { start: displayTime(first), end: displayTime(last), duration: displayTime(subtractTime(last, first)) },
        },
      },
    });
  }
  if (errors.length || !clock) return { success: false, value: null, errors };
  const count: number | null = frameIndex(cursor, clock.rate, "nearest");
  // Detect overflow of computed displayTime(activeEnd) or collapsed span bounds.
  if (count === null || spans.some(({ entry }: ISpan): boolean =>
    entry.start >= entry.end || entry.activeEnd === Infinity)) {
    fault(-1, "entries", sequence.id, "The edit exceeds clock precision.", "Use a shorter edit or longer distinguishable spans.");
    return { success: false, value: null, errors };
  }
  const display: IAutoMovieSequenceDisplay = {
    id: sequence.id, name: sequence.name, rate: clock.rate, duration: displayTime(cursor),
    entries: spans.map((span: ISpan): IAutoMovieSequenceDisplay.IEntry => span.entry),
  };
  const boundaries: Map<number, IRatio> = new Map();
  for (const span of spans)
    for (const time of [span.start, span.activeStart, span.activeEnd, span.end]) {
      const displayed: number = displayTime(time);
      const index: number | null = displayed === 0 ? 0 : exactFrameCount(clock, displayed);
      if (index === null) continue;
      const other: IRatio | undefined = boundaries.get(index);
      if (other && subtractTime(other, time).n !== 0n) {
        fault(-1, "entries", displayed, "Distinct cuts identify one encoded boundary.", "Use distinct boundary times.");
        return { success: false, value: null, errors };
      }
      boundaries.set(index, time);
    }
  if (!sequence.layers?.length) return { success: true, value: { display, spans, layers: [], count, boundaries } };
  const layers: ReturnType<typeof layoutLayers> =
    layoutLayers(sequence.layers, sources, { display, spans, count, boundaries });
  if (!layers.success) return layers;
  return { success: true, value: { spans, layers: layers.value, count, boundaries, display: { ...display,
    layers: sequence.layers.map(({ id }, i: number): IAutoMovieSequenceDisplay.ILayer => ({ id,
      clips: layers.value.flatMap(({ segments, entry }) => segments[1] === i && entry.type === "play" ? [entry] : []) })),
  } } };
}
