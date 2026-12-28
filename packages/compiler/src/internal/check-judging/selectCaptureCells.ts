import { AutoMovieGeometryCaptureRecord } from "@automovie/geometry";
import type {
  IAutoMovieCaptureObservationError,
  IAutoMovieCaptureRecord,
  IAutoMovieCaptureRecordDrawnCell,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieCompilerCheckJudging } from "../../services/AutoMovieCompilerCheckJudging";
import type { ICaptureSelection } from "./ICaptureSelection";
import type { ICaptureSettled } from "./ICaptureSettled";
import { isChosenTime } from "./isChosenTime";

/** Choose the cells of a record that can show a capture check, or tell why none can. */
export function selectCaptureCells(
  { check, record }: AutoMovieCompilerCheckJudging.ICaptureRequest,
): ICaptureSelection | ICaptureSettled {
  function settle(
    state: AutoMovieCompilerCheckJudging.IVerdict["state"],
    message: string,
  ): ICaptureSettled {
    return {
      type: "settled",
      verdict: { state, message, evidence: check.record },
    };
  }
  const observation: IAutoMovieResult<
    IAutoMovieCaptureRecord.IObserved,
    IAutoMovieCaptureObservationError,
    null
  > = AutoMovieGeometryCaptureRecord.observe(record);
  if (!observation.success)
    return settle(
      "unobserved",
      observation.errors.map(describeObservationError).join("\n"),
    );
  const capture: IAutoMovieCaptureRecord.IObserved = observation.value;
  if (capture.subject !== check.subject)
    return settle("unobserved", OTHER_SUBJECT);

  const rows: IAutoMovieCaptureRecord.IObservationCell[] = capture.rows.filter(
    ({ time }: IAutoMovieCaptureRecord.IObservationCell): boolean =>
      isChosenTime(check.at, {
        filmTime: time.seconds,
        ...(time.frame === null ? {} : { outputFrame: time.frame }),
      }),
  );
  if (
    rows.some(
      ({ view, pass }: IAutoMovieCaptureRecord.IObservationCell): boolean =>
        view !== check.view || pass !== check.pass,
    )
  )
    return settle(
      "unobserved",
      `Capture the selected interval through only ${check.view} / ${check.pass}; this audit combines other views or passes.`,
    );
  if (rows.length === 0)
    return settle("unobserved", "The requested samples were not captured.");
  const drawn: IAutoMovieCaptureRecordDrawnCell[] = rows.filter(
    (row): row is IAutoMovieCaptureRecordDrawnCell => row.success,
  );
  if (drawn.length !== rows.length)
    return settle("failed", "A selected capture cell failed to draw.");

  const passSpansRaw: IFrameSpan[] = [];
  const failSpansRaw: IFrameSpan[] = [];
  const framelessBySecond: Map<number, boolean> = new Map();
  const allBySecond: Map<number, boolean> = new Map();
  for (const range of capture.coverage) {
    if (range.scope !== check.occurrence) continue;
    const { coverage } = range;
    if (
      coverage.check !== check.diagnostic.check ||
      coverage.key !== check.diagnostic.key
    )
      continue;
    const { first, last, samples } = range;
    const { success } = coverage;
    const hasFrames: boolean =
      first.outputFrame !== undefined && last.outputFrame !== undefined;
    if (hasFrames) {
      const lo: number = first.outputFrame!;
      const hi: number = last.outputFrame!;
      if (lo <= hi && samples === hi - lo + 1)
        (success ? passSpansRaw : failSpansRaw).push({ lo, hi });
    }
    if (first.filmTime === last.filmTime) {
      recordSecond(allBySecond, first.filmTime, success);
      if (!hasFrames) recordSecond(framelessBySecond, first.filmTime, success);
    }
  }
  const passSpans: readonly IFrameSpan[] = mergeSpans(passSpansRaw);
  const failSpans: readonly IFrameSpan[] = mergeSpans(failSpansRaw);
  return {
    type: "cells",
    capture,
    cells: drawn.filter(({ time: { frame, seconds } }: IAutoMovieCaptureRecordDrawnCell): boolean => {
      if (frame === null) return allBySecond.get(seconds) === true;
      const frameless: boolean | undefined = framelessBySecond.get(seconds);
      if (frameless === false || inSpans(failSpans, frame)) return false;
      return frameless === true || inSpans(passSpans, frame);
    }),
  };
}

interface IFrameSpan {
  readonly lo: number;
  readonly hi: number;
}

/** Record singleton film-time coverage, letting any covering failure dominate. */
function recordSecond(
  map: Map<number, boolean>,
  second: number,
  success: boolean,
): void {
  if (!success) map.set(second, false);
  else if (!map.has(second)) map.set(second, true);
}

/** Sort and coalesce overlapping closed frame intervals for O(log S) lookup. */
function mergeSpans(spans: IFrameSpan[]): readonly IFrameSpan[] {
  if (spans.length <= 1) return spans;
  spans.sort((a, b) => a.lo - b.lo || a.hi - b.hi);
  const merged: IFrameSpan[] = [spans[0]!];
  for (let i: number = 1; i < spans.length; ++i) {
    const next: IFrameSpan = spans[i]!;
    const last: IFrameSpan = merged[merged.length - 1]!;
    if (next.lo <= last.hi) {
      if (next.hi > last.hi) merged[merged.length - 1] = { lo: last.lo, hi: next.hi };
    } else merged.push(next);
  }
  return merged;
}

/** Binary search whether `frame` falls inside any sorted disjoint closed span. */
function inSpans(spans: readonly IFrameSpan[], frame: number): boolean {
  let lo: number = 0;
  let hi: number = spans.length - 1;
  while (lo <= hi) {
    const mid: number = (lo + hi) >>> 1;
    const span: IFrameSpan = spans[mid]!;
    if (frame < span.lo) hi = mid - 1;
    else if (frame > span.hi) lo = mid + 1;
    else return true;
  }
  return false;
}

function describeObservationError(
  { cause, reason }: IAutoMovieCaptureObservationError,
): string {
  switch (cause) {
    case "missing":
      return "Run the scoped capture to write its record.";
    case "unfinished":
      return "The capture has not finished.";
    case "malformed":
      return OTHER_SUBJECT;
    default:
      return reason;
  }
}

const OTHER_SUBJECT: string =
  "Capture the selected subject with its diagnostic enabled.";
