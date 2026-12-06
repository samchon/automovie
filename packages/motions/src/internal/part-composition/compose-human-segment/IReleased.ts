import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

/**
 * What a chain of overlays hands its channels on by: each one's place in the
 * person's order, its span and its claim.
 */
export type IReleased = Pick<
  IAutoMovieMotionHumanSegment.IOverlay,
  "index" | "entryTime" | "end" | "channels"
>;
