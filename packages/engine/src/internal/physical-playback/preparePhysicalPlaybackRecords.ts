import type {
  IAutoMoviePhysicalPlayback,
  IAutoMoviePhysicalSegmentState,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";
import { copyPhysicalSegmentState } from "./copyPhysicalSegmentState";
import { decodePhysicalPlaybackRecord } from "./decodePhysicalPlaybackRecord";
import type { preparePhysicalPlaybackSegment } from "./preparePhysicalPlaybackSegment";
import type { ReadPhysicalPlaybackSegment } from "./ReadPhysicalPlaybackSegment";

/**
 * Prepare a segment's reader of its stored records, indexing the frames its
 * held runs omit.
 *
 * The two most recently decoded records stay decoded by stored index, as ozz's
 * sampling context retains each track's decompressed left and right keys and
 * refreshes only the ones a new interval replaces (ozz-animation 744eb9d,
 * src/animation/runtime/sampling_job.cc, `UpdateCacheCursor` and `Decompress`).
 * A held run therefore decodes once, and a move to the next interval decodes
 * only its new right record. Exact and held reads return fresh copies, so no
 * caller can change a decoded record; the most recently read curve serves
 * every read inside its interval.
 */
export function preparePhysicalPlaybackRecords(
  view: DataView,
  first: number,
  stride: number,
  frames: number,
  runs: readonly IAutoMoviePhysicalPlayback.IHeld[],
  hasBreak: (step: number) => boolean,
  between: ReturnType<typeof preparePhysicalPlaybackSegment>,
): ReadPhysicalPlaybackSegment {
  // Two slots, the more recently used first.
  let recentIndex: number = -1;
  let recent: IAutoMoviePhysicalSegmentState | null = null;
  let olderIndex: number = -1;
  let older: IAutoMoviePhysicalSegmentState | null = null;
  function record(index: number): IAutoMoviePhysicalSegmentState {
    if (index === recentIndex) return recent!;
    const found: IAutoMoviePhysicalSegmentState =
      index === olderIndex
        ? older!
        : decodePhysicalPlaybackRecord(view, first + index * stride);
    olderIndex = recentIndex;
    older = recent;
    recentIndex = index;
    recent = found;
    return found;
  }
  let omitted: number = 0;
  const stored: number[] = runs.map(({ from, to }): number => {
    const index: number = from - omitted;
    omitted += to - from;
    return index;
  });
  const after = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    runs.length,
    (index) => runs[index]!.from,
  );
  let prepared: number = -1;
  let curve: ReturnType<typeof between>;
  return (frame, u) => {
    const run: number = after(frame) - 1;
    const end: number = runs[run]?.to ?? -1;
    const index: number =
      run < 0 ? frame : stored[run]! + Math.max(0, frame - end);
    if (u === 0 || frame < end || frame + 1 >= frames)
      return copyPhysicalSegmentState(record(index));
    if (prepared !== frame) {
      const left: IAutoMoviePhysicalSegmentState = record(index);
      curve = between(left, record(index + 1), hasBreak(frame));
      prepared = frame;
    }
    return curve(u);
  };
}
