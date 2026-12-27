import type { AutoMovieFilmPresentation } from "../../services/AutoMovieFilmPresentation";
import type { IPresentationGrid } from "./IPresentationGrid";
import { gridSecond } from "./gridSecond";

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
  if (
    !Array.isArray(cut) || cut.length === 0 || grid === null || observed === null
  )
    return unavailable("No verified cut for this review window");
  const start: number = gridSecond(grid, observed.firstFrame);
  const end: number = gridSecond(grid, observed.endFrame);
  let selected: AutoMovieFilmPresentation.IResolvedCut | null = null;
  let nextFrame: number = 0;
  let touching: number = 0;
  for (const [index, entry] of (cut as unknown[]).entries()) {
    if (!isEntry(entry) || entry.liveFrames[0] !== nextFrame)
      return unavailable("The published cut is incomplete");
    const [first, last]: IEntry["liveFrames"] = entry.liveFrames;
    nextFrame = last;
    // Compare plain edit boundaries on whole frames, so that a frame rate such as
    // 24000/1001 cannot carry a rounded second into the next entry. Only a transition
    // reaches beyond the entry, and it has seconds alone.
    const startsBeforeEnd: boolean =
      entry.activeStart === entry.start
        ? first < observed.endFrame
        : entry.activeStart < end;
    const endsAfterStart: boolean =
      entry.activeEnd === entry.end
        ? observed.firstFrame < last
        : start < entry.activeEnd;
    if (startsBeforeEnd && endsAfterStart) touching++;
    if (
      entry.play !== null &&
      first <= observed.firstFrame &&
      observed.endFrame <= last
    )
      selected = { success: true, entry: index, shot: entry.play.shotId };
  }
  if (nextFrame !== grid.frameCount)
    return unavailable("The published cut does not cover the decoded frames");
  return selected === null || touching !== 1
    ? {
        success: false,
        type: "ambiguous",
        reason: "The marked window crosses an edit or transition",
      }
    : selected;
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
