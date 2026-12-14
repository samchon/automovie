import type { IAutoMoviePhysicalSegmentState } from "@automovie/interface";

/** A segment's reader of its stored state at a frame and fraction. */
export type ReadPhysicalPlaybackSegment = (
  frame: number,
  u: number,
) => IAutoMoviePhysicalSegmentState;
