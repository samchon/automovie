import type { AutoMovieFilmPresentation } from "../../services/AutoMovieFilmPresentation";
import type { IPresentationGrid } from "./IPresentationGrid";
import { gridSecond } from "./gridSecond";

/**
 * Validate a reported cut once against its presentation grid and return a
 * reusable resolver that answers each observed window in `O(log C)` via binary
 * search instead of re-validating and scanning every cut entry per request.
 */
export function prepareCutIdentification(
  cut: unknown,
  grid: IPresentationGrid | null,
): (
  observed: AutoMovieFilmPresentation.IObserved | null,
) => AutoMovieFilmPresentation.IPlacement["cut"] {
  if (!Array.isArray(cut) || cut.length === 0 || grid === null) {
    const fixed: AutoMovieFilmPresentation.IUnassignedCut = unavailable(
      "No verified cut for this review window",
    );
    return (): AutoMovieFilmPresentation.IPlacement["cut"] => fixed;
  }
  const entries: IEntry[] = [];
  let nextFrame: number = 0;
  for (let index: number = 0; index < cut.length; ++index) {
    const entry: unknown = cut[index];
    if (!isEntry(entry) || entry.liveFrames[0] !== nextFrame) {
      const fixed: AutoMovieFilmPresentation.IUnassignedCut = unavailable(
        "The published cut is incomplete",
      );
      return (observed): AutoMovieFilmPresentation.IPlacement["cut"] =>
        observed === null
          ? unavailable("No verified cut for this review window")
          : fixed;
    }
    nextFrame = entry.liveFrames[1];
    entries.push(entry);
  }
  if (nextFrame !== grid.frameCount) {
    const fixed: AutoMovieFilmPresentation.IUnassignedCut = unavailable(
      "The published cut does not cover the decoded frames",
    );
    return (observed): AutoMovieFilmPresentation.IPlacement["cut"] =>
      observed === null
        ? unavailable("No verified cut for this review window")
        : fixed;
  }

  // Prefix maximum of activeEnd and suffix minimum of activeStart allow
  // pruning all non-overlapping entries while preserving exact transition rules.
  const count: number = entries.length;
  const maxActiveEndPrefix: Float64Array = new Float64Array(count);
  const maxLiveEndPrefix: Int32Array = new Int32Array(count);
  const minActiveStartSuffix: Float64Array = new Float64Array(count);
  let maxEnd: number = -Infinity;
  let maxLive: number = -1;
  for (let i: number = 0; i < count; ++i) {
    const e: IEntry = entries[i]!;
    if (e.activeEnd > maxEnd) maxEnd = e.activeEnd;
    if (e.liveFrames[1] > maxLive) maxLive = e.liveFrames[1];
    maxActiveEndPrefix[i] = maxEnd;
    maxLiveEndPrefix[i] = maxLive;
  }
  let minStart: number = Infinity;
  for (let i: number = count - 1; i >= 0; --i) {
    const e: IEntry = entries[i]!;
    if (e.activeStart < minStart) minStart = e.activeStart;
    minActiveStartSuffix[i] = minStart;
  }

  return (
    observed: AutoMovieFilmPresentation.IObserved | null,
  ): AutoMovieFilmPresentation.IPlacement["cut"] => {
    if (observed === null)
      return unavailable("No verified cut for this review window");
    const start: number = gridSecond(grid, observed.firstFrame);
    const end: number = gridSecond(grid, observed.endFrame);

    // Lower bound: first index `lo` where either activeEnd > start or liveEnd > firstFrame.
    let lo: number = 0;
    let hi: number = count;
    while (lo < hi) {
      const mid: number = (lo + hi) >>> 1;
      if (
        maxActiveEndPrefix[mid]! <= start &&
        maxLiveEndPrefix[mid]! <= observed.firstFrame
      )
        lo = mid + 1;
      else hi = mid;
    }

    let selected: AutoMovieFilmPresentation.IResolvedCut | null = null;
    let touching: number = 0;
    for (let index: number = lo; index < count; ++index) {
      const entry: IEntry = entries[index]!;
      const [first, last]: IEntry["liveFrames"] = entry.liveFrames;
      if (
        minActiveStartSuffix[index]! >= end &&
        first >= observed.endFrame
      )
        break;
      const startsBeforeEnd: boolean =
        entry.activeStart === entry.start
          ? first < observed.endFrame
          : entry.activeStart < end;
      const endsAfterStart: boolean =
        entry.activeEnd === entry.end
          ? observed.firstFrame < last
          : start < entry.activeEnd;
      if (startsBeforeEnd && endsAfterStart) {
        ++touching;
        if (touching > 1)
          return {
            success: false,
            type: "ambiguous",
            reason: "The marked window crosses an edit or transition",
          };
      }
      if (
        entry.play !== null &&
        first <= observed.firstFrame &&
        observed.endFrame <= last
      )
        selected = { success: true, entry: index, shot: entry.play.shotId };
    }
    return selected === null || touching !== 1
      ? {
          success: false,
          type: "ambiguous",
          reason: "The marked window crosses an edit or transition",
        }
      : selected;
  };
}

/**
 * Identify the one entry of a reported cut that owns all the frames.
 *
 * The cut is parsed JSON of any shape, so each member is tested before it is used. A cut
 * that leaves out a frame of the film identifies nothing.
 */
export function identifyCut(
  cut: unknown,
  grid: IPresentationGrid | null,
  observed: AutoMovieFilmPresentation.IObserved | null,
): AutoMovieFilmPresentation.IPlacement["cut"] {
  return prepareCutIdentification(cut, grid)(observed);
}

function unavailable(
  reason: string,
): AutoMovieFilmPresentation.IUnassignedCut {
  return { success: false, type: "unavailable", reason };
}

/** Whether an entry has its spans in order and names the shot that it plays, if it plays one. */
function isEntry(entry: unknown): entry is IEntry {
  return (
    isRecord(entry) &&
    isName(entry.entryId) &&
    isSecond(entry.start) &&
    isSecond(entry.end) &&
    isSecond(entry.activeStart) &&
    isSecond(entry.activeEnd) &&
    entry.activeStart <= entry.start &&
    entry.start <= entry.end &&
    entry.end <= entry.activeEnd &&
    (entry.type === "gap"
      ? entry.play === null
      : entry.type === "play" &&
        isRecord(entry.play) &&
        isName(entry.play.shotId)) &&
    Array.isArray(entry.liveFrames) &&
    entry.liveFrames.length === 2 &&
    isFrame(entry.liveFrames[0]) &&
    isFrame(entry.liveFrames[1]) &&
    entry.liveFrames[0] <= entry.liveFrames[1]
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isName(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

function isSecond(value: unknown): value is number {
  return typeof value === "number" && value >= 0;
}

function isFrame(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/** What an entry of a reported cut has to tell. */
interface IEntry {
  readonly start: number;
  readonly end: number;

  /** Span with the transitions at both sides. */
  readonly activeStart: number;
  readonly activeEnd: number;

  /** `null` for a gap. */
  readonly play: IPlay | null;

  /** Frames from the first up to the end in which the entry is live. */
  readonly liveFrames: readonly [first: number, end: number];
}

interface IPlay {
  readonly shotId: string;
}
