import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Proximal and distal axis points of the hand and the foot. */
export interface IHumanF1SegmentLengthsAxesResult {
  hand: [AutoMovieVector3Tuple, AutoMovieVector3Tuple];
  foot: [AutoMovieVector3Tuple, AutoMovieVector3Tuple];
}
