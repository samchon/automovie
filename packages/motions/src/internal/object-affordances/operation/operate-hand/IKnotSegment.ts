import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The elbow's place between two knots: the ratio the segment starts at, the
 * ratio it ends at, and its place in the arm's frame along the segment.
 */
export interface IKnotSegment {
  start: number;
  end: number;
  place: (u: number) => IAutoMovieVector3;
}
