import type {
  IAutoMovieCaptureObservationError,
  IAutoMovieCaptureRecord,
  IAutoMovieCaptureRecordDrawnCell,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieProductionCheck,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieGeometryCaptureRecord } from "../../render/AutoMovieGeometryCaptureRecord";

/**
 * Filter a single capture observation by diagnostic coverage and prepare still-digest and
 * episode/unmatched-error intersection evaluation.
 *
 * Records that settle before still inspection return `type: "settled"` with an empty still
 * list so callers make no still-file or digest demand.
 */
export function prepareCaptureCoverage(
  observation: IAutoMovieResult<
    IAutoMovieCaptureRecord.IObserved,
    IAutoMovieCaptureObservationError,
    null
  >,
  query: AutoMovieGeometryCaptureRecord.ICoverageQuery,
): AutoMovieGeometryCaptureRecord.IPreparedCoverage {
  if (!observation.success)
    return {
      type: "settled",
      outcome: {
        state: "unobserved",
        reason: "observation-error",
        errors: observation.errors,
      },
      stills: [],
    };

  const capture: IAutoMovieCaptureRecord.IObserved = observation.value;
  if (capture.subject !== query.subject)
    return {
      type: "settled",
      outcome: { state: "unobserved", reason: "other-subject" },
      stills: [],
    };

  const drawn: IAutoMovieCaptureRecordDrawnCell[] = [];
  const at: IAutoMovieProductionCheck.ICaptureTime = { ...query.at };
  const { occurrence, diagnostic: { check, key } } = query;
  let minFrame: number = Infinity;
  let maxFrame: number = -Infinity;
  let minSecond: number = Infinity;
  let maxSecond: number = -Infinity;
  let hasOffGrid: boolean = false;
  let hasDrawFailed: boolean = false;
  for (let i: number = 0; i < capture.rows.length; ++i) {
    const row: IAutoMovieCaptureRecord.IObservationCell = capture.rows[i]!;
    const { frame, seconds } = row.time;
    if (!isChosenTime(at, seconds, frame)) continue;
    if (row.view !== query.view || row.pass !== query.pass)
      return {
        type: "settled",
        outcome: { state: "unobserved", reason: "mixed-view-or-pass" },
        stills: [],
      };
    if (!row.success) {
      hasDrawFailed = true;
      continue;
    }
    if (hasDrawFailed) continue;
    drawn.push(row);
    if (frame === null) hasOffGrid = true;
    else {
      minFrame = Math.min(minFrame, frame);
      maxFrame = Math.max(maxFrame, frame);
      minSecond = Math.min(minSecond, seconds);
      maxSecond = Math.max(maxSecond, seconds);
    }
  }
  if (!hasDrawFailed && drawn.length === 0)
    return {
      type: "settled",
      outcome: { state: "unobserved", reason: "no-samples" },
      stills: [],
    };
  if (hasDrawFailed)
    return {
      type: "settled",
      outcome: { state: "failed", reason: "draw-failed" },
      stills: [],
    };

  // Only an exact-second request can select an off-grid row. A single
  // requested frame likewise needs one verdict, without sorting any spans.
  let atSecond: boolean | undefined;
  let atFrame: boolean | undefined;
  const passSpans: IFrameSpan[] = [];
  const failSpans: IFrameSpan[] = [];
  const frameless: Map<number, boolean> = new Map();
  for (const range of capture.coverage) {
    if (range.scope !== occurrence) continue;
    const { coverage } = range;
    if (coverage.check !== check || coverage.key !== key) continue;
    const { first, last, samples } = range;
    const { success } = coverage;
    const lo: number | undefined = first.outputFrame;
    const hi: number | undefined = last.outputFrame;
    if (lo !== undefined && hi !== undefined) {
      if (lo <= maxFrame && hi >= minFrame && samples === hi - lo + 1) {
        if (minFrame === maxFrame) atFrame = atFrame !== false && success;
        else (success ? passSpans : failSpans).push({ lo, hi });
      }
    } else if (
      samples === 1 &&
      first.filmTime === last.filmTime &&
      minSecond <= first.filmTime && first.filmTime <= maxSecond
    )
      recordSecond(frameless, first.filmTime, success);
    if (
      hasOffGrid &&
      at.type === "second" &&
      samples === 1 &&
      (lo === undefined || hi === undefined || lo === hi) &&
      first.filmTime === at.second &&
      last.filmTime === at.second
    )
      atSecond = atSecond !== false && success;
  }
  mergeSpans(passSpans);
  mergeSpans(failSpans);
  const files: Set<string> = new Set();
  // Compact the local selection in capture order, without copying rows again.
  let kept: number = 0;
  for (const row of drawn) {
    const { frame, seconds } = row.time;
    const singleton: boolean | undefined = frameless.get(seconds);
    const failed: boolean = singleton === false || atSecond === false ||
      (frame !== null && (atFrame === false || inSpans(failSpans, frame)));
    if (failed) {
      if (at.type === "frames") continue;
      // A framed failure and an off-grid success at this same second
      // address one requested instant, irrespective of capture row order.
      kept = 0;
      files.clear();
      break;
    }
    if (frame === null) {
      if (atSecond !== true) continue;
    } else if (singleton !== true && atFrame !== true && !inSpans(passSpans, frame))
      continue;
    drawn[kept++] = row;
    files.add(row.file);
  }
  drawn.length = kept;
  const cells: readonly IAutoMovieCaptureRecordDrawnCell[] = drawn;

  const expected: number = at.type === "second" ? 1 : at.endFrame - at.fromFrame;
  return {
    type: "cells",
    capture,
    cells,
    stills: [...files],
    evaluate(
      digests: ReadonlyMap<string, string | null>,
    ): AutoMovieGeometryCaptureRecord.ICoverageEvaluation {
      const frames: Set<number> | undefined =
        at.type === "frames" && expected > 1 ? new Set() : undefined;
      let observed: number = 0;
      let from: number = Infinity;
      let to: number = -Infinity;
      for (const { file, fileSha256, time } of cells) {
        const digest: string | null = digests.get(file) ?? null;
        if (digest === null || digest !== fileSha256) continue;
        if (at.type === "second") {
          // All matching rows share one instant, including off-grid repeats.
          observed = 1;
          to = at.second;
          from = to;
          break;
        }
        frames?.add(time.frame!);
        observed = frames?.size ?? 1;
        from = Math.min(from, time.seconds);
        to = Math.max(to, time.seconds);
      }
      if (observed !== expected)
        return {
          state: "unobserved",
          reason: "incomplete-stills",
          observed,
          expected,
        };

      let hasOverlap: boolean = false;
      for (const episode of capture.episodes) {
        if (
          episode.scope !== occurrence ||
          episode.worst.finding.check !== check ||
          episode.worst.finding.key !== key ||
          !overlaps(episode, from, to)
        )
          continue;
        hasOverlap = true;
        // A stronger witness outside the selection does not erase an
        // independently confirmed first witness inside it.
        const { worst, first } = episode;
        const failure: IAutoMovieInspectionDiagnostics.IObservation | undefined =
          confirmedAt(at, worst) ? worst :
          first.finding.check === check && first.finding.key === key &&
            confirmedAt(at, first) ? first : undefined;
        if (failure !== undefined)
          return {
            state: "failed",
            reason: "confirmed-episode",
            message: failure.finding.message,
          };
      }
      if (hasOverlap)
        return { state: "unobserved", reason: "overlapping-episode" };
      if (
        capture.unmatched.some(
          (entry: IAutoMovieCaptureRecord.IUnmatchedError): boolean =>
            entry.scope === occurrence &&
            entry.check === check &&
            entry.key === key &&
            touches(entry.uncovered, from, to),
        )
      )
        return { state: "unobserved", reason: "unmatched-coverage" };
      return { state: "passed", observed };
    },
  };
}

interface IFrameSpan {
  readonly lo: number;
  readonly hi: number;
}

/** Whether a sample lies at the second or in the half-open frames of a capture check. */
function isChosenTime(
  at: IAutoMovieProductionCheck.ICaptureTime,
  seconds: number,
  frame: number | null | undefined,
): boolean {
  return at.type === "second"
    ? seconds === at.second
    : frame !== null && frame !== undefined && at.fromFrame <= frame && frame < at.endFrame;
}

function confirmedAt(
  at: IAutoMovieProductionCheck.ICaptureTime,
  { finding, time }: IAutoMovieInspectionDiagnostics.IObservation,
): boolean {
  return finding.category === "error" && finding.confidence === "confirmed" &&
    isChosenTime(at, time.filmTime, time.outputFrame);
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
function mergeSpans(spans: IFrameSpan[]): void {
  if (spans.length <= 1) return;
  spans.sort((a, b) => a.lo - b.lo || a.hi - b.hi);
  let end: number = 0;
  for (let i: number = 1; i < spans.length; ++i) {
    const next: IFrameSpan = spans[i]!;
    const last: IFrameSpan = spans[end]!;
    if (next.lo <= last.hi) {
      if (next.hi > last.hi) spans[end] = { lo: last.lo, hi: next.hi };
    } else spans[++end] = next;
  }
  spans.length = end + 1;
}

/** Binary search whether `frame` falls inside any sorted disjoint closed span. */
function inSpans(spans: readonly IFrameSpan[], frame: number): boolean {
  let lo: number = 0;
  let hi: number = spans.length - 1;
  while (lo <= hi) {
    const mid: number = lo + ((hi - lo) >>> 1);
    const span: IFrameSpan = spans[mid]!;
    if (frame < span.lo) hi = mid - 1;
    else if (frame > span.hi) lo = mid + 1;
    else return true;
  }
  return false;
}

/** Both the inspected interval and its retained witnesses can meet the selection. */
function overlaps(
  { first, firstSample, last, worst }: IAutoMovieInspectionDiagnostics.IEpisode,
  from: number,
  to: number,
): boolean {
  const a: number = first.time.filmTime;
  const b: number = last.filmTime;
  const c: number = worst.time.filmTime;
  const start: number = firstSample?.filmTime ?? a;
  if (Math.min(start, a, b, c) <= to && from <= Math.max(start, a, b, c))
    return true;
  // An interval can require a retake, but does not confirm its endpoints.
  const left: IAutoMovieInspectionDiagnostics.IInterval | undefined =
    first.finding.witness.interval;
  const right: IAutoMovieInspectionDiagnostics.IInterval | undefined =
    worst.finding.witness.interval;
  return (left !== undefined && left.start <= to && from <= left.end) ||
    (right !== undefined && right.start <= to && from <= right.end);
}

/** Whether an uncovered interval meets the seconds. One of unknown extent may. */
function touches(
  ranges: readonly IAutoMovieInspectionDiagnostics.IInterval[] | undefined,
  from: number,
  to: number,
): boolean {
  return (
    ranges === undefined ||
    ranges.length === 0 ||
    ranges.some(
      ({ start, end }: IAutoMovieInspectionDiagnostics.IInterval): boolean =>
        start <= to && from <= end,
    )
  );
}
