import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
  IAutoMovieResult,
  IAutoMovieSequence,
  IAutoMovieSequenceDisplay,
} from "@automovie/interface";

import type { IFilmResult } from "../binding/IFilmResult";
import type { IFilmFinding } from "../diagnostics/IFilmFinding";
import type { IFindings } from "../diagnostics/IFindings";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import { gather } from "../diagnostics/gather";
import type { IPreparedFrameClock } from "../production-clock/IPreparedFrameClock";
import { exactFrameCount } from "../production-clock/exactFrameCount";
import { prepareFrameClock } from "../production-clock/prepareFrameClock";
import type { IEdit } from "./IEdit";
import type { ILaidEntry } from "./ILaidEntry";
import type { ILayerSpan } from "./ILayerSpan";
import type { IRatio } from "./IRatio";
import type { ISourceRange } from "./ISourceRange";
import type { ISpan } from "./ISpan";
import { addTime } from "./addTime";
import { admitTransitions } from "./admitTransitions";
import { centralRange } from "./centralRange";
import { displayTime } from "./displayTime";
import { exactSeconds } from "./exactSeconds";
import { frameIndex } from "./frameIndex";
import { frameTime } from "./frameTime";
import { layoutLayers } from "./layoutLayers";
import { orderTime } from "./orderTime";
import { scaleTime } from "./scaleTime";
import { subtractTime } from "./subtractTime";

/**
 * Lay the entries of a sequence on the clock of the film.
 *
 * An entry that has no shot or no length is left out, and the others join. Every
 * other fault is laid out as near as possible to what was asked. Each is a finding.
 * Null remains for an edit without a clock or without a single entry.
 *
 * @param sources The part of its shot that each play and clip can show, or null
 *   for one whose shot already has its findings.
 * @param failures Why the shot of an entry cannot be bound, by its position.
 * @reference [OpenTimelineIO](https://github.com/AcademySoftwareFoundation/OpenTimelineIO):
 * the ranges of a track and its transitions
 */
export function layoutEdit(
  sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence>,
  sources: ReadonlyMap<string, ISourceRange | null>,
  failures?: ReadonlyMap<number, IAutoMovieResult.IFailure<null, IFilmFinding>>,
  debit?: IAutoMovieCompilerRequest["debit"],
): IFilmResult<IEdit, IEdit | null> {
  const found: IFindings = { errors: [], warnings: [] };
  const clock: IPreparedFrameClock | null = prepareFrameClock(sequence.rate);
  const ids: Set<string> = new Set();
  const laid: ILaidEntry[] = [];
  const zero: IRatio = exactSeconds(0);
  const one: IRatio = exactSeconds(1);
  function fault(
    i: number,
    field: string,
    value: unknown,
    reason: string,
    fix: string,
  ): void {
    found.errors.push(
      filmFinding(
        "film.edit",
        "edit",
        i < 0 ? [field] : ["entries", i, field],
        value,
        "An invertible edit inside the available source",
        reason,
        fix,
      ),
    );
  }
  if (clock === null)
    fault(-1, "rate", sequence.rate, "Invalid output rate.", "Use positive safe integer terms.");
  if (!sequence.entries.length)
    fault(-1, "entries", [], "The edit has no picture.", "Add a play or filled gap.");
  for (const [index, input] of sequence.entries.entries()) {
    debit?.("operations");
    const { id } = input;
    const failure: IAutoMovieResult.IFailure<null, IFilmFinding> | undefined = failures?.get(
      index,
    );
    if (failure) gather(found, failure, index);
    if (ids.has(id)) {
      fault(
        index,
        "id",
        id,
        "Repeated entry id. Only the first entry of this id is played.",
        "Give each play or gap its own id.",
      );
      continue;
    }
    ids.add(id);
    if (input.type === "gap") {
      const frames: number = Math.round(input.frames);
      const usable: boolean = Number.isSafeInteger(frames) && frames > 0;
      if (!usable || frames !== input.frames) fault(index, "frames", input.frames,
        `Invalid gap length. ${usable ? `The gap lasts ${frames} frames.` : "The gap is left out."}`,
        "Specify a positive whole number of frames.");
      if (usable) laid.push({ type: "gap", index, input, frames });
      continue;
    }
    if (failure) continue;
    const source: ISourceRange | null | undefined = sources.get(id);
    if (!source) {
      if (source === undefined)
        fault(index, "shot", input.shot.id, "No bound source. The play is left out.", "Select an available shot.");
      continue;
    }
    if (input.playbackRate <= 0) fault(index, "playbackRate", input.playbackRate,
      "The source map has no positive inverse. The shot plays at its own speed.", "Choose a positive playback rate.");
    const { offset, limit, reason }: ReturnType<typeof centralRange> = centralRange(
      input.trim,
      source,
    );
    if (reason !== null)
      fault(index, "trim", input.trim, reason, "Select increasing bounds inside the shot.");
    const speed: IRatio = input.playbackRate > 0
      ? exactSeconds(input.playbackRate)
      : one;
    laid.push({
      type: "play",
      index,
      input,
      source,
      offset,
      limit,
      speed,
      played: scaleTime(subtractTime(limit, offset), { n: speed.d, d: speed.n }),
    });
  }
  if (!clock || !laid.length) return conclude<IEdit | null>(null, found);

  const transitions: ReturnType<typeof admitTransitions> = admitTransitions(
    laid,
    (at, value, reason, fix): void =>
      fault(at, "transition", value, reason, fix),
  );
  const spans: ISpan[] = [];
  let cursor: IRatio = zero;
  for (const [i, entry] of laid.entries()) {
    debit?.("occurrences");
    const { index } = entry;
    const start: IRatio = cursor;
    if (entry.type === "gap") {
      const { frames, input } = entry;
      cursor = addTime(start, frameTime(frames, clock.rate));
      const [begin, end]: readonly [number, number] = [
        displayTime(start),
        displayTime(cursor),
      ];
      spans.push({
        index,
        start,
        end: cursor,
        activeStart: start,
        activeEnd: cursor,
        origin: zero,
        offset: zero,
        speed: one,
        entry: {
          type: "gap",
          entryId: input.id,
          frames,
          filler: input.filler,
          play: null,
          start: begin,
          end,
          activeStart: begin,
          activeEnd: end,
        },
      });
      continue;
    }
    const { input, source, offset, limit, speed, played } = entry;
    cursor = addTime(start, played);
    const transition: typeof transitions[number] = transitions[i]!;
    const leading: IRatio = exactSeconds(transitions[i - 1]?.inOffset ?? 0);
    const trailing: IRatio = exactSeconds(transition?.outOffset ?? 0);
    const activeStart: IRatio = subtractTime(start, leading);
    const activeEnd: IRatio = addTime(cursor, trailing);
    const first: IRatio = subtractTime(offset, scaleTime(leading, speed));
    const last: IRatio = addTime(limit, scaleTime(trailing, speed));
    spans.push({
      index,
      start,
      end: cursor,
      activeStart,
      activeEnd,
      offset,
      speed,
      origin: source.start,
      markers: source.markers ?? [],
      entry: {
        type: "play",
        entryId: input.id,
        filler: null,
        start: displayTime(start),
        end: displayTime(cursor),
        activeStart: displayTime(activeStart),
        activeEnd: displayTime(activeEnd),
        play: {
          shotId: input.shot.id,
          playbackRate: displayTime(speed),
          transition,
          played: displayTime(subtractTime(activeEnd, activeStart)),
          central: {
            start: displayTime(offset),
            end: displayTime(limit),
            duration: displayTime(subtractTime(limit, offset)),
          },
          trim: {
            start: displayTime(first),
            end: displayTime(last),
            duration: displayTime(subtractTime(last, first)),
          },
        },
      },
    });
  }
  const count: number | null = frameIndex(cursor, clock.rate, "nearest");
  // Detect overflow of computed displayTime(activeEnd) or collapsed span bounds.
  if (count === null || spans.some(({ entry }: ISpan): boolean =>
    entry.start >= entry.end || entry.activeEnd === Infinity)) {
    fault(
      -1,
      "entries",
      sequence.id,
      "The edit exceeds clock precision.",
      "Use a shorter edit or longer distinguishable spans.",
    );
    return conclude<IEdit | null>(null, found);
  }
  const display: IAutoMovieSequenceDisplay = {
    id: sequence.id,
    name: sequence.name,
    rate: clock.rate,
    duration: displayTime(cursor),
    entries: spans.map(
      (span: ISpan): IAutoMovieSequenceDisplay.IEntry => span.entry,
    ),
  };
  const boundaries: Map<number, IRatio> = new Map();
  const located = new Map<number, number | null>();
  const fields = ["start", "activeStart", "activeEnd", "end"] as const;
  for (const span of spans)
    for (const field of fields) {
      const time: IRatio = span[field];
      const displayed: number = span.entry[field];
      let index: number | null | undefined = located.get(displayed);
      if (index === undefined) {
        index = displayed === 0 ? 0 : exactFrameCount(clock, displayed);
        located.set(displayed, index);
      }
      // Different exact cuts can round to the same displayed second.
      if (index === null) continue;
      const other: IRatio | undefined = boundaries.get(index);
      if (!other) {
        debit?.("boundaries");
        boundaries.set(index, time);
      }
      else if (orderTime(other, time) !== 0n) fault(-1, "entries", displayed,
        "Distinct cuts identify one encoded boundary. Its frame shows the edit at the first of them.", "Use distinct boundary times.");
    }
  const edit: IEdit = {
    display,
    spans,
    layers: [],
    layerRuns: [],
    count,
    boundaries,
  };
  if (!sequence.layers?.length) return conclude<IEdit | null>(edit, found);
  const layers: readonly ILayerSpan[] = gather(found, layoutLayers(sequence.layers, sources, edit, ids, debit)) ??
    [];
  const layerRuns: ILayerSpan[][] = [];
  const layerBoundaries = new Map<number, IRatio>();
  const validIntervals: [IRatio, IRatio][] = [];
  let currentRun: ILayerSpan[] | null = null;
  let prevEnd: IRatio | null = null;
  let layerMinStart: IRatio | undefined;
  let layerMaxEnd: IRatio | undefined;
  for (let i: number = 0; i < layers.length; ++i) {
    const span: ILayerSpan = layers[i]!;
    const valid: boolean =
      span.start.n * span.end.d < span.end.n * span.start.d;
    if (valid) {
      if (!layerBoundaries.has(span.entry.start)) {
        debit?.("boundaries");
        layerBoundaries.set(span.entry.start, span.start);
      }
      if (!layerBoundaries.has(span.entry.end)) {
        debit?.("boundaries");
        layerBoundaries.set(span.entry.end, span.end);
      }
      validIntervals.push([span.start, span.end]);
      if (layerMinStart === undefined || orderTime(span.start, layerMinStart) < 0n)
        layerMinStart = span.start;
      if (layerMaxEnd === undefined || orderTime(span.end, layerMaxEnd) > 0n)
        layerMaxEnd = span.end;
    }
    if (
      valid &&
      currentRun !== null &&
      prevEnd !== null &&
      prevEnd.n * span.start.d <= span.start.n * prevEnd.d
    ) {
      currentRun.push(span);
      prevEnd = span.end;
    } else if (valid) {
      currentRun = [span];
      layerRuns.push(currentRun);
      prevEnd = span.end;
    } else {
      currentRun = null;
      prevEnd = null;
    }
  }
  const layerSpans: [IRatio, IRatio][] = [];
  if (validIntervals.length > 0) {
    validIntervals.sort((a, b): number => {
      const diff: bigint = orderTime(a[0], b[0]);
      if (diff !== 0n) return diff < 0n ? -1 : 1;
      const endDiff: bigint = orderTime(a[1], b[1]);
      return endDiff < 0n ? -1 : endDiff > 0n ? 1 : 0;
    });
    let curStart: IRatio = validIntervals[0]![0];
    let curEnd: IRatio = validIntervals[0]![1];
    for (let i: number = 1; i < validIntervals.length; ++i) {
      const [nextStart, nextEnd] = validIntervals[i]!;
      if (orderTime(nextStart, curEnd) <= 0n) {
        if (orderTime(nextEnd, curEnd) > 0n) curEnd = nextEnd;
      } else {
        layerSpans.push([curStart, curEnd]);
        curStart = nextStart;
        curEnd = nextEnd;
      }
    }
    layerSpans.push([curStart, curEnd]);
  }
  const clipsByLayer: IAutoMovieSequenceDisplay.IClip[][] =
    sequence.layers.map((): IAutoMovieSequenceDisplay.IClip[] => []);
  for (const { segments, entry, weights } of layers) {
    if (entry.type !== "play") continue;
    const layerIndex: number = segments[1] as number;
    clipsByLayer[layerIndex]?.push(weights ? { ...entry, weights } : entry);
  }
  return conclude<IEdit | null>(
    {
      ...edit,
      layers,
      layerBoundaries,
      layerRuns,
      layerSpans,
      ...(layerMinStart === undefined ? {} : { layerMinStart }),
      ...(layerMaxEnd === undefined ? {} : { layerMaxEnd }),
      display: {
        ...display,
        layers: sequence.layers.map(
          ({ id }, i: number): IAutoMovieSequenceDisplay.ILayer => ({
            id,
            clips: clipsByLayer[i]!,
          }),
        ),
      },
    },
    found,
  );
}
