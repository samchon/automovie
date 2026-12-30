import type {
  IAutoMovieCaptureObservationError,
  IAutoMovieCaptureRecord,
  IAutoMovieCaptureRecordDrawnCell,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieProductionCheck,
  IAutoMovieProductionCheckCapture,
  IAutoMovieResult,
} from "@automovie/interface";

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
  query: {
    readonly subject: string;
    readonly occurrence: string;
    readonly view: IAutoMovieCaptureRecord.IObservationCell["view"];
    readonly pass: IAutoMovieCaptureRecord.IObservationCell["pass"];
    readonly at: IAutoMovieProductionCheck.ICaptureTime;
    readonly diagnostic: Pick<IAutoMovieProductionCheckCapture["diagnostic"], "check" | "key">;
  },
):
  | {
      readonly type: "settled";
      readonly outcome:
        | {
            readonly state: "unobserved";
            readonly reason: "observation-error";
            readonly errors: readonly IAutoMovieCaptureObservationError[];
          }
        | {
            readonly state: "unobserved";
            readonly reason: "other-subject" | "mixed-view-or-pass" | "no-samples";
          }
        | {
            readonly state: "failed";
            readonly reason: "draw-failed";
          };
      readonly stills: readonly [];
    }
  | {
      readonly type: "cells";
      readonly capture: IAutoMovieCaptureRecord.IObserved;
      readonly cells: readonly IAutoMovieCaptureRecordDrawnCell[];
      readonly stills: readonly string[];
      evaluate(digests: ReadonlyMap<string, string | null>):
        | {
            readonly state: "unobserved";
            readonly reason: "incomplete-stills";
            readonly observed: number;
            readonly expected: number;
          }
        | {
            readonly state: "failed";
            readonly reason: "confirmed-episode";
            readonly message: string;
          }
        | {
            readonly state: "unobserved";
            readonly reason: "overlapping-episode" | "unmatched-coverage";
          }
        | {
            readonly state: "passed";
            readonly observed: number;
          };
    } {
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
  let chosenCount: number = 0;
  let hasDrawFailed: boolean = false;
  for (let i: number = 0; i < capture.rows.length; ++i) {
    const row: IAutoMovieCaptureRecord.IObservationCell = capture.rows[i]!;
    if (
      !isChosenTime(query.at, {
        filmTime: row.time.seconds,
        ...(row.time.frame === null ? {} : { outputFrame: row.time.frame }),
      })
    )
      continue;
    ++chosenCount;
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
    if (!hasDrawFailed) drawn.push(row);
  }
  if (chosenCount === 0)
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

  const passSpansRaw: IFrameSpan[] = [];
  const failSpansRaw: IFrameSpan[] = [];
  const framelessBySecond: Map<number, boolean> = new Map();
  const allBySecond: Map<number, boolean> = new Map();
  for (const range of capture.coverage) {
    if (range.scope !== query.occurrence) continue;
    const { coverage } = range;
    if (
      coverage.check !== query.diagnostic.check ||
      coverage.key !== query.diagnostic.key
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
  const cells: readonly IAutoMovieCaptureRecordDrawnCell[] = drawn.filter(
    ({ time: { frame, seconds } }: IAutoMovieCaptureRecordDrawnCell): boolean => {
      if (frame === null) return allBySecond.get(seconds) === true;
      const frameless: boolean | undefined = framelessBySecond.get(seconds);
      if (frameless === false || inSpans(failSpans, frame)) return false;
      return frameless === true || inSpans(passSpans, frame);
    },
  );
  const stills: readonly string[] = [
    ...new Set(cells.map(({ file }: IAutoMovieCaptureRecordDrawnCell): string => file)),
  ];

  return {
    type: "cells",
    capture,
    cells,
    stills,
    evaluate(digests: ReadonlyMap<string, string | null>) {
      const expected: number =
        query.at.type === "second" ? 1 : query.at.endFrame - query.at.fromFrame;
      const observed: Set<number> = new Set();
      let from: number = Infinity;
      let to: number = -Infinity;
      for (const { file, fileSha256, time } of cells) {
        const digest: string | null = digests.get(file) ?? null;
        if (digest === null || digest !== fileSha256) continue;
        observed.add(time.frame ?? time.seconds);
        from = Math.min(from, time.seconds);
        to = Math.max(to, time.seconds);
      }
      if (observed.size !== expected)
        return {
          state: "unobserved",
          reason: "incomplete-stills",
          observed: observed.size,
          expected,
        };

      let hasOverlap: boolean = false;
      for (const episode of capture.episodes) {
        if (
          episode.scope !== query.occurrence ||
          episode.worst.finding.check !== query.diagnostic.check ||
          episode.worst.finding.key !== query.diagnostic.key ||
          !overlaps(episode, from, to)
        )
          continue;
        hasOverlap = true;
        const { worst } = episode;
        if (
          worst.finding.category === "error" &&
          worst.finding.confidence === "confirmed" &&
          isChosenTime(query.at, worst.time)
        )
          return {
            state: "failed",
            reason: "confirmed-episode",
            message: worst.finding.message,
          };
      }
      if (hasOverlap)
        return { state: "unobserved", reason: "overlapping-episode" };
      if (
        capture.unmatched.some(
          (entry: IAutoMovieCaptureRecord.IUnmatchedError): boolean =>
            entry.scope === query.occurrence &&
            entry.check === query.diagnostic.check &&
            entry.key === query.diagnostic.key &&
            touches(entry.uncovered, from, to),
        )
      )
        return { state: "unobserved", reason: "unmatched-coverage" };
      return { state: "passed", observed: observed.size };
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
  time: IAutoMovieInspectionDiagnostics.ITime,
): boolean {
  return at.type === "second"
    ? time.filmTime === at.second
    : time.outputFrame !== undefined &&
        at.fromFrame <= time.outputFrame &&
        time.outputFrame < at.endFrame;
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

/** Whether the seen extent of an episode, its worst sample included, meets the seconds. */
function overlaps(
  { first, last, worst }: IAutoMovieInspectionDiagnostics.IEpisode,
  from: number,
  to: number,
): boolean {
  const a: number = first.time.filmTime;
  const b: number = last.filmTime;
  const c: number = worst.time.filmTime;
  return Math.min(a, b, c) <= to && from <= Math.max(a, b, c);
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
