import type { IAutoMoviePlaybackEntry } from "@automovie/interface";

import type { IEntryFrameSpan } from "./IEntryFrameSpan";
import { firstFrameAtOrAfter } from "./firstFrameAtOrAfter";

/**
 * The film frames a played entry occupies: those whose second lies in
 * `[start, start + played)`, cut at the film's frame count.
 */
export function entryFrameSpan(
  entry: IAutoMoviePlaybackEntry,
  fps: number,
  totalFrames: number,
): IEntryFrameSpan {
  return {
    entry,
    first: Math.min(totalFrames, firstFrameAtOrAfter(entry.start, fps)),
    end: Math.min(
      totalFrames,
      firstFrameAtOrAfter(entry.start + entry.played, fps),
    ),
  };
}
