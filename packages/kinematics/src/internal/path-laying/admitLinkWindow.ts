import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * Compute continuous crossing admissibility over `domain` for a portal or space link (#8813).
 *
 * Intersects `domain` with certain/possible reach and control `open` spans, complements proven
 * `blocked` spans and unresolved `undecided` bracket spans in an exact O(n log n) endpoint sweep
 * (zero timestamp sampling), retains the longest certain and possible continuous spans before
 * duration filtering, and returns a three-valued fail-closed verdict (`"open"`, `"undecided"`,
 * or `"refused"`).
 */
export function admitLinkWindow(
  props: admitLinkWindow.IProps,
): admitLinkWindow.IResult {
  const {
    domain,
    crossingSeconds,
    open,
    possibleOpen,
    blocked = [],
    undecided = [],
  } = props;
  if (
    !Number.isFinite(domain.start) ||
    !Number.isFinite(domain.end) ||
    !(domain.end > domain.start) ||
    !Number.isFinite(crossingSeconds) ||
    !(crossingSeconds >= 0)
  )
    return REFUSED;

  // Non-finite blocked/undecided bounds must fail closed rather than being dropped as clear.
  const hasCorruptBlocked: boolean = blocked.some(isNonFiniteSpan);
  if (hasCorruptBlocked) return REFUSED;
  const hasCorruptUndecided: boolean = undecided.some(isNonFiniteSpan);

  // Certain open reach/control windows inside domain.
  const certainAvailable: readonly IAutoMovieMotionInterval[] =
    open === undefined ? [domain] : clipAndMerge(open, domain);

  // Possible open reach/control windows (superset of certainAvailable when reach/control has brackets).
  const possibleAvailable: readonly IAutoMovieMotionInterval[] =
    possibleOpen === undefined
      ? certainAvailable
      : mergeSortedIntervals(certainAvailable, clipAndMerge(possibleOpen, domain));

  if (possibleAvailable.length === 0) return REFUSED;

  const mergedBlocked: readonly IAutoMovieMotionInterval[] = clipAndMerge(
    blocked,
    domain,
  );
  const possibleSpans: readonly IAutoMovieMotionInterval[] = subtractIntervals(
    possibleAvailable,
    mergedBlocked,
  );

  const mergedUndecided: readonly IAutoMovieMotionInterval[] =
    undecided.length === 0 && possibleOpen === undefined
      ? []
      : mergeSortedIntervals(
          clipAndMerge(undecided, domain),
          possibleOpen === undefined
            ? []
            : subtractIntervals(possibleAvailable, certainAvailable),
        );
  const certainSpans: readonly IAutoMovieMotionInterval[] =
    hasCorruptUndecided || certainAvailable.length === 0
      ? []
      : possibleOpen === undefined && !mergedUndecided.length
        ? possibleSpans
        : subtractIntervals(
            certainAvailable,
            mergedUndecided.length === 0
              ? mergedBlocked
              : mergeSortedIntervals(mergedBlocked, mergedUndecided),
          );

  // Measure longest continuous certain and possible spans BEFORE duration filtering.
  const longestCertain: number = maxSpanLength(certainSpans);
  const longestPossible: number = maxSpanLength(possibleSpans);

  // Exact inclusive crossing duration boundary (no excess epsilon).
  const windows: readonly IAutoMovieMotionInterval[] = certainSpans.filter(
    ({ start, end }) => end - start >= crossingSeconds,
  );
  const possibleWindows: readonly IAutoMovieMotionInterval[] =
    possibleSpans.filter(({ start, end }) => end - start >= crossingSeconds);

  const verdict: admitLinkWindow.Verdict =
    windows.length > 0
      ? "open"
      : possibleWindows.length > 0
        ? "undecided"
        : "refused";
  const bracket: readonly [number, number] | undefined = selectBracket(
    verdict,
    possibleWindows,
    mergedUndecided,
    hasCorruptUndecided,
    domain,
  );
  return {
    admitted: verdict === "open",
    verdict,
    windows,
    possibleWindows,
    certainSpans,
    possibleSpans,
    longestCertain,
    longestPossible,
    earliest: windows.length > 0 ? windows[0]!.start : null,
    ...(bracket !== undefined ? { bracket } : {}),
  };
}

export namespace admitLinkWindow {
  /** Three-valued continuous crossing verdict over a domain (#8813). */
  export type Verdict = "open" | "undecided" | "refused";

  /** Inputs for interval crossing admissibility (#8813). */
  export interface IProps {
    /** Overall half-open time domain `[start, end)` under consideration. */
    readonly domain: IAutoMovieMotionInterval;

    /** Minimum continuous crossing duration in seconds required to traverse the link. */
    readonly crossingSeconds: number;

    /**
     * Optional certainly open reach/control intervals (e.g., moving endpoints staying within
     * reach and portal state proven open). Absent treats the whole `domain` as certainly open.
     */
    readonly open?: readonly IAutoMovieMotionInterval[];

    /**
     * Optional possibly open reach/control intervals when reach or control boundaries carry
     * undecided brackets. Always unioned with `open` (or `domain` when `open` is absent).
     */
    readonly possibleOpen?: readonly IAutoMovieMotionInterval[];

    /**
     * Proven obstruction, clearance breach, or closed-portal intervals excluded from both
     * certain and possible crossing spans over `domain`.
     */
    readonly blocked?: readonly IAutoMovieMotionInterval[];

    /**
     * Unresolved or undecided bracket intervals (e.g., closure bracket `[1.9, 2.1]`) excluded
     * from certain spans (fail-closed) while retained in possible spans to distinguish
     * `"undecided"` from `"refused"`.
     */
    readonly undecided?: readonly IAutoMovieMotionInterval[];
  }

  /** Continuous three-valued crossing verdict and span breakdown over `domain`. */
  export interface IResult {
    /** True strictly when `verdict === "open"` (fail-closed on `"undecided"` and `"refused"`). */
    readonly admitted: boolean;

    /** Three-valued continuous verdict: `"open"`, `"undecided"`, or `"refused"`. */
    readonly verdict: Verdict;

    /** Maximal disjoint certainly open windows `[start, end)` with `end - start >= crossingSeconds`. */
    readonly windows: readonly IAutoMovieMotionInterval[];

    /** Maximal disjoint possibly open windows `[start, end)` with `end - start >= crossingSeconds`. */
    readonly possibleWindows: readonly IAutoMovieMotionInterval[];

    /** All maximal disjoint certainly open spans before duration filtering. */
    readonly certainSpans: readonly IAutoMovieMotionInterval[];

    /** All maximal disjoint possibly open spans before duration filtering. */
    readonly possibleSpans: readonly IAutoMovieMotionInterval[];

    /** Duration in seconds of the longest continuous certainly open span before duration filtering. */
    readonly longestCertain: number;

    /** Duration in seconds of the longest continuous possibly open span before duration filtering. */
    readonly longestPossible: number;

    /** Earliest certainly admissible crossing start second, or `null` when none fits. */
    readonly earliest: number | null;

    /**
     * Earliest unresolved time bracket `[start, end]` (such as a closure bracket `[1.9, 2.1]`)
     * when undecided clearance, reach, or control spans exist over `domain`.
     */
    readonly bracket?: readonly [number, number];
  }
}

const REFUSED: admitLinkWindow.IResult = Object.freeze({
  admitted: false,
  verdict: "refused",
  windows: Object.freeze([]),
  possibleWindows: Object.freeze([]),
  certainSpans: Object.freeze([]),
  possibleSpans: Object.freeze([]),
  longestCertain: 0,
  longestPossible: 0,
  earliest: null,
});

function isNonFiniteSpan({ start, end }: IAutoMovieMotionInterval): boolean {
  return !Number.isFinite(start) || !Number.isFinite(end);
}

function clipAndMerge(
  spans: readonly IAutoMovieMotionInterval[],
  domain: IAutoMovieMotionInterval,
): IAutoMovieMotionInterval[] {
  const clipped: IAutoMovieMotionInterval[] = [];
  for (let i: number = 0; i < spans.length; ++i) {
    const span: IAutoMovieMotionInterval = spans[i]!;
    if (!Number.isFinite(span.start) || !Number.isFinite(span.end)) continue;
    const start: number = Math.max(domain.start, span.start);
    const end: number = Math.min(domain.end, span.end);
    if (end > start) clipped.push({ start, end });
  }
  if (clipped.length <= 1) return clipped;
  clipped.sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: IAutoMovieMotionInterval[] = [clipped[0]!];
  for (let i: number = 1; i < clipped.length; ++i) {
    const next: IAutoMovieMotionInterval = clipped[i]!;
    const last: IAutoMovieMotionInterval = merged[merged.length - 1]!;
    if (next.start <= last.end) {
      if (next.end > last.end)
        merged[merged.length - 1] = { start: last.start, end: next.end };
    } else {
      merged.push(next);
    }
  }
  return merged;
}

function mergeSortedIntervals(
  a: readonly IAutoMovieMotionInterval[],
  b: readonly IAutoMovieMotionInterval[],
): IAutoMovieMotionInterval[] {
  if (a.length === 0) return b.length === 0 ? [] : [...b];
  if (b.length === 0) return [...a];
  const merged: IAutoMovieMotionInterval[] = [];
  let i: number = 0;
  let j: number = 0;
  while (i < a.length || j < b.length) {
    const next: IAutoMovieMotionInterval =
      j >= b.length || (i < a.length && (a[i]!.start < b[j]!.start || (a[i]!.start === b[j]!.start && a[i]!.end <= b[j]!.end)))
        ? a[i++]!
        : b[j++]!;
    if (merged.length === 0) {
      merged.push(next);
    } else {
      const last: IAutoMovieMotionInterval = merged[merged.length - 1]!;
      if (next.start <= last.end) {
        if (next.end > last.end)
          merged[merged.length - 1] = { start: last.start, end: next.end };
      } else {
        merged.push(next);
      }
    }
  }
  return merged;
}

function subtractIntervals(
  available: readonly IAutoMovieMotionInterval[],
  excluded: readonly IAutoMovieMotionInterval[],
): IAutoMovieMotionInterval[] {
  if (available.length === 0) return [];
  if (excluded.length === 0) return [...available];
  const free: IAutoMovieMotionInterval[] = [];
  let blockIndex: number = 0;
  for (let i: number = 0; i < available.length; ++i) {
    const span: IAutoMovieMotionInterval = available[i]!;
    let cursor: number = span.start;
    while (
      blockIndex < excluded.length &&
      excluded[blockIndex]!.end <= cursor
    )
      ++blockIndex;
    let scan: number = blockIndex;
    while (scan < excluded.length && excluded[scan]!.start < span.end) {
      const block: IAutoMovieMotionInterval = excluded[scan]!;
      if (block.start > cursor) free.push({ start: cursor, end: block.start });
      if (block.end > cursor) cursor = block.end;
      if (cursor >= span.end) break;
      ++scan;
    }
    if (cursor < span.end) free.push({ start: cursor, end: span.end });
  }
  return free;
}

function maxSpanLength(spans: readonly IAutoMovieMotionInterval[]): number {
  let longest: number = 0;
  for (let i: number = 0; i < spans.length; ++i) {
    const span: IAutoMovieMotionInterval = spans[i]!;
    const length: number = span.end - span.start;
    if (length > longest) longest = length;
  }
  return longest;
}

function selectBracket(
  verdict: admitLinkWindow.Verdict,
  possibleWindows: readonly IAutoMovieMotionInterval[],
  brackets: readonly IAutoMovieMotionInterval[],
  hasCorruptUndecided: boolean,
  domain: IAutoMovieMotionInterval,
): readonly [number, number] | undefined {
  if (verdict === "undecided" && possibleWindows.length > 0) {
    const firstWindow: IAutoMovieMotionInterval = possibleWindows[0]!;
    for (let i: number = 0; i < brackets.length; ++i) {
      const span: IAutoMovieMotionInterval = brackets[i]!;
      if (span.start < firstWindow.end && span.end > firstWindow.start)
        return [span.start, span.end];
    }
    if (hasCorruptUndecided) return [domain.start, domain.end];
  }
  if (brackets.length > 0) {
    const first: IAutoMovieMotionInterval = brackets[0]!;
    return [first.start, first.end];
  }
  if (hasCorruptUndecided) return [domain.start, domain.end];
  return undefined;
}
