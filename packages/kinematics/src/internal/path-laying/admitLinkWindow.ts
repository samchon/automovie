import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * Compute the maximal half-open admissible crossing windows `[start, end)` inside
 * `domain` for a portal or space link (#8813).
 *
 * Intersects `domain` with any `open` reach/control intervals, complements all
 * `blocked` intervals (such as Physics continuous clearance breaches and undecided
 * spans), and retains only windows long enough for `crossingSeconds`.
 * Performs an exact O(n log n) sweep over interval endpoints with zero timestamp sampling.
 */
export function admitLinkWindow(
  props: admitLinkWindow.IProps,
): admitLinkWindow.IResult {
  const { domain, crossingSeconds, open, blocked = [] } = props;
  if (!(domain.end > domain.start) || !(crossingSeconds >= 0))
    return { admitted: false, windows: [], earliest: null };

  // Start with the domain intersected with any declared open reach/control windows.
  let available: IAutoMovieMotionInterval[];
  if (open === undefined) {
    available = [{ start: domain.start, end: domain.end }];
  } else {
    const clippedOpen: IAutoMovieMotionInterval[] = [];
    for (const span of open) {
      const start: number = Math.max(domain.start, span.start);
      const end: number = Math.min(domain.end, span.end);
      if (end > start) clippedOpen.push({ start, end });
    }
    available = mergeIntervals(clippedOpen);
  }
  if (available.length === 0)
    return { admitted: false, windows: [], earliest: null };

  // Subtract every blocked interval (clearance breach, undecided span, closed portal).
  const clippedBlocked: IAutoMovieMotionInterval[] = [];
  for (const span of blocked) {
    const start: number = Math.max(domain.start, span.start);
    const end: number = Math.min(domain.end, span.end);
    if (end > start) clippedBlocked.push({ start, end });
  }
  const mergedBlocked: readonly IAutoMovieMotionInterval[] =
    mergeIntervals(clippedBlocked);

  const free: IAutoMovieMotionInterval[] = [];
  let blockIndex: number = 0;
  for (const span of available) {
    let cursor: number = span.start;
    while (
      blockIndex < mergedBlocked.length &&
      mergedBlocked[blockIndex]!.end <= cursor
    )
      ++blockIndex;
    let scan: number = blockIndex;
    while (
      scan < mergedBlocked.length &&
      mergedBlocked[scan]!.start < span.end
    ) {
      const block: IAutoMovieMotionInterval = mergedBlocked[scan]!;
      if (block.start > cursor) free.push({ start: cursor, end: block.start });
      if (block.end > cursor) cursor = block.end;
      if (cursor >= span.end) break;
      ++scan;
    }
    if (cursor < span.end) free.push({ start: cursor, end: span.end });
  }

  const windows: readonly IAutoMovieMotionInterval[] = free.filter(
    ({ start, end }) => end - start >= crossingSeconds,
  );
  return {
    admitted: windows.length > 0,
    windows,
    earliest: windows.length > 0 ? windows[0]!.start : null,
  };
}

export namespace admitLinkWindow {
  /** Inputs for interval crossing admissibility (#8813). */
  export interface IProps {
    /** Overall half-open time domain `[start, end)` under consideration. */
    readonly domain: IAutoMovieMotionInterval;

    /** Minimum continuous crossing duration in seconds required to traverse the link. */
    readonly crossingSeconds: number;

    /**
     * Optional admissible reach/control intervals (e.g., moving endpoints staying within
     * reach or portal state open). Absent treats the whole `domain` as open.
     */
    readonly open?: readonly IAutoMovieMotionInterval[];

    /**
     * Proven obstruction, breach, closed-portal, or undecided intervals that must be
     * excluded (fail-closed) over `domain`.
     */
    readonly blocked?: readonly IAutoMovieMotionInterval[];
  }

  /** Admissible crossing windows over `domain`. */
  export interface IResult {
    /** True when at least one continuous crossing window fits `crossingSeconds`. */
    readonly admitted: boolean;

    /** Maximal disjoint admissible windows `[start, end)` with `end - start >= crossingSeconds`. */
    readonly windows: readonly IAutoMovieMotionInterval[];

    /** Earliest admissible crossing start second, or `null` when none fits. */
    readonly earliest: number | null;
  }
}

function mergeIntervals(
  spans: readonly IAutoMovieMotionInterval[],
): IAutoMovieMotionInterval[] {
  if (spans.length <= 1) return [...spans];
  const sorted: IAutoMovieMotionInterval[] = [...spans].sort(
    (a, b) => a.start - b.start || a.end - b.end,
  );
  const merged: IAutoMovieMotionInterval[] = [sorted[0]!];
  for (let i: number = 1; i < sorted.length; ++i) {
    const next: IAutoMovieMotionInterval = sorted[i]!;
    const last: IAutoMovieMotionInterval = merged[merged.length - 1]!;
    if (next.start <= last.end) {
      if (next.end > last.end) merged[merged.length - 1] = { start: last.start, end: next.end };
    } else {
      merged.push(next);
    }
  }
  return merged;
}
