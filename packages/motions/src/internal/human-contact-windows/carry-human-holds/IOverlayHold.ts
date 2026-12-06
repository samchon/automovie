import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

/** A hold supplied by an overlay, by its slot in the person's holds. */
export interface IOverlayHold {
  index: number;
  source: IAutoMovieMotionHumanSegment;
}
