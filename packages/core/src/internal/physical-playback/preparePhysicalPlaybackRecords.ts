import type { IAutoMoviePhysicalPlayback } from "@automovie/interface";

import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";
import type { ReadPhysicalPlaybackSegment } from "./ReadPhysicalPlaybackSegment";
import { decodePhysicalPlaybackRecords } from "./decodePhysicalPlaybackRecords";
import type { preparePhysicalPlaybackSegment } from "./preparePhysicalPlaybackSegment";
import { readPhysicalPlaybackRecord } from "./readPhysicalPlaybackRecord";

/**
 * Prepare a segment's reader of its `count` stored records, indexing the frames
 * its held runs omit.
 *
 * Every stored record is decoded once here, so a read indexes prepared fields
 * and decodes nothing: a held run reads its one record, and an interval reads
 * its two endpoints from the same table. Exact and held reads return fresh
 * output; the most recently read curve serves every read inside its interval.
 */
export function preparePhysicalPlaybackRecords(
  view: DataView,
  first: number,
  stride: number,
  frames: number,
  count: number,
  runs: readonly IAutoMoviePhysicalPlayback.IHeld[],
  hasBreak: (step: number) => boolean,
  between: ReturnType<typeof preparePhysicalPlaybackSegment>,
): ReadPhysicalPlaybackSegment {
  const records: Float64Array = decodePhysicalPlaybackRecords(
    view,
    first,
    stride,
    count,
  );
  let omitted: number = 0;
  const stored: number[] = runs.map(({ from, to }): number => {
    const index: number = from - omitted;
    omitted += to - from;
    return index;
  });
  const after: (t: number) => number = prepareFirstAfter(
    runs.length,
    (index: number): number => runs[index]!.from,
  );
  let prepared: number = -1;
  let curve: ReturnType<ReturnType<typeof preparePhysicalPlaybackSegment>>;
  return (frame, u) => {
    const run: number = after(frame) - 1;
    const end: number = runs[run]?.to ?? -1;
    const index: number =
      run < 0 ? frame : stored[run]! + Math.max(0, frame - end);
    if (u === 0 || frame < end || frame + 1 >= frames)
      return readPhysicalPlaybackRecord(records, index);
    if (prepared !== frame) {
      curve = between(
        readPhysicalPlaybackRecord(records, index),
        readPhysicalPlaybackRecord(records, index + 1),
        hasBreak(frame),
      );
      prepared = frame;
    }
    return curve(u);
  };
}
