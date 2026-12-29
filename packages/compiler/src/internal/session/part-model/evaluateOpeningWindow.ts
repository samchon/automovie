import type { IAutoMovieMotionInterval } from "@automovie/interface";
import { AutoMovieKinematicsPathLaying } from "@automovie/kinematics";

/**
 * Evaluate a continuous three-valued crossing verdict (`"open" | "undecided" | "refused"`)
 * over `domain` for `crossingSeconds` (#8813).
 *
 * Delegates ordered interval sweeps to Kinematics (`AutoMovieKinematicsPathLaying.admitLink`)
 * BEFORE duration filtering so `longestCertain` (subtracting both `blocked` and `undecided`)
 * and `longestPossible` (subtracting only `blocked`) are preserved separately:
 * - `crossingSeconds <= longestCertain` -> `"open"`
 * - `longestCertain < crossingSeconds <= longestPossible` -> `"undecided"` (with closure bracket)
 * - `crossingSeconds > longestPossible` -> `"refused"`
 */
export function evaluateOpeningWindow(
  props: evaluateOpeningWindow.IProps,
): evaluateOpeningWindow.IResult {
  const { domain, crossingSeconds, open, blocked = [], undecided = [] } = props;
  if (
    !(domain.start > -Infinity) ||
    !(domain.end < Infinity) ||
    !(domain.end > domain.start) ||
    !(crossingSeconds >= 0) ||
    !(crossingSeconds < Infinity)
  ) {
    return {
      verdict: "refused",
      longestCertain: 0,
      longestPossible: 0,
      certainWindows: [],
      possibleWindows: [],
      earliest: null,
    };
  }

  const certainAll = AutoMovieKinematicsPathLaying.admitLink({
    domain,
    crossingSeconds: 0,
    ...(open !== undefined ? { open } : {}),
    blocked: undecided.length === 0 ? blocked : [...blocked, ...undecided],
  }).windows;

  const possibleAll =
    undecided.length === 0
      ? certainAll
      : AutoMovieKinematicsPathLaying.admitLink({
          domain,
          crossingSeconds: 0,
          ...(open !== undefined ? { open } : {}),
          blocked,
        }).windows;

  let longestCertain: number = 0;
  for (const span of certainAll) {
    const len: number = span.end - span.start;
    if (len > longestCertain) longestCertain = len;
  }
  let longestPossible: number = 0;
  for (const span of possibleAll) {
    const len: number = span.end - span.start;
    if (len > longestPossible) longestPossible = len;
  }

  const certainWindows: readonly IAutoMovieMotionInterval[] = certainAll.filter(
    ({ start, end }) => end - start >= crossingSeconds,
  );
  const possibleWindows: readonly IAutoMovieMotionInterval[] = possibleAll.filter(
    ({ start, end }) => end - start >= crossingSeconds,
  );

  if (certainWindows.length > 0) {
    return {
      verdict: "open",
      longestCertain,
      longestPossible,
      certainWindows,
      possibleWindows,
      earliest: certainWindows[0]!.start,
    };
  }

  if (possibleWindows.length > 0) {
    const bracket = firstIntersectingSpan(undecided, possibleWindows, domain);
    return {
      verdict: "undecided",
      longestCertain,
      longestPossible,
      certainWindows,
      possibleWindows,
      earliest: null,
      ...(bracket !== undefined ? { bracket } : {}),
    };
  }

  const blockBracket = firstIntersectingSpan(blocked, [domain], domain);
  return {
    verdict: "refused",
    longestCertain,
    longestPossible,
    certainWindows,
    possibleWindows,
    earliest: null,
    ...(blockBracket !== undefined ? { bracket: blockBracket } : {}),
  };
}

export namespace evaluateOpeningWindow {
  export type Verdict = "open" | "undecided" | "refused";

  export interface IProps {
    readonly domain: IAutoMovieMotionInterval;
    readonly crossingSeconds: number;
    readonly open?: readonly IAutoMovieMotionInterval[];
    readonly blocked?: readonly IAutoMovieMotionInterval[];
    readonly undecided?: readonly IAutoMovieMotionInterval[];
  }

  export interface IResult {
    readonly verdict: Verdict;
    readonly longestCertain: number;
    readonly longestPossible: number;
    readonly certainWindows: readonly IAutoMovieMotionInterval[];
    readonly possibleWindows: readonly IAutoMovieMotionInterval[];
    readonly earliest: number | null;
    readonly bracket?: readonly [number, number];
  }
}

function firstIntersectingSpan(
  spans: readonly IAutoMovieMotionInterval[],
  windows: readonly IAutoMovieMotionInterval[],
  domain: IAutoMovieMotionInterval,
): readonly [number, number] | undefined {
  let chosen: readonly [number, number] | undefined;
  for (const span of spans) {
    const start: number = Math.max(domain.start, span.start);
    const end: number = Math.min(domain.end, span.end);
    if (!(end > start)) continue;
    const hitsWindow: boolean = windows.some(
      (win) => start < win.end && end > win.start,
    );
    if (!hitsWindow) continue;
    if (
      chosen === undefined ||
      start < chosen[0] ||
      (start === chosen[0] && end < chosen[1])
    ) {
      chosen = [start, end];
    }
  }
  return chosen;
}
